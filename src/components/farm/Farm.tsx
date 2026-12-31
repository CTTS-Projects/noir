"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import type { Farm as People } from "./people";

/**
 * A painted juice farm with people in 3D. The painting comes with a still picture of the people. The moving ones load when
 * the visitor gets near, and take the still's place once they are drawn. The still stays for people who asked for less
 * motion or less data, and on devices that cannot keep up.
 */
export function Farm() {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = scene.current!, stage = box.querySelector<HTMLElement>(".farm-stage")!, tractor = box.querySelector<HTMLElement>(".farm-tractor")!;
    let people: People | undefined, canvas: HTMLCanvasElement | undefined, seen = false, over = false;
    let request = 0, last = 0, clock = 0, unit = 1, density = 2, frames = 0, spent = 0;

    const draw = () => people!.frame(clock, new DOMMatrix(getComputedStyle(tractor).transform).e / unit);
    const fit = () => {
      if (!people) return;
      const b = box.getBoundingClientRect(), s = stage.getBoundingClientRect(), sharp = Math.min(devicePixelRatio, density);
      unit = s.width / 2400;
      people.view({ x: (b.left - s.left) / unit, y: (b.top - s.top) / unit, w: b.width / unit, h: b.height / unit, pxW: Math.round(b.width * sharp), pxH: Math.round(b.height * sharp) });
      draw();
    };
    const stop = () => {
      over = true;
      cancelAnimationFrame(request);
      box.removeAttribute("data-3d");
      people?.dispose();
      canvas?.remove();
      people = undefined;
    };
    const tick = (now: number) => {
      request = 0;
      if (!people || !seen) return;
      const gap = Math.min(now - last, 100);
      last = now;
      clock += gap / 1000;
      draw();
      // under about 22 frames a second: draw fewer pixels, and if that is not enough go back to the still
      spent += gap;
      if (++frames === 45) {
        const slow = spent / frames > 45;
        frames = spent = 0;
        if (slow && density === 1) return stop();
        if (slow) { density = 1; fit(); }
      }
      request = requestAnimationFrame(tick);
    };
    const play = () => {
      if (!people || !seen || request) return;
      last = performance.now();
      request = requestAnimationFrame(tick);
    };
    const load = async () => {
      canvas = document.createElement("canvas");
      canvas.addEventListener("webglcontextlost", stop);
      try {
        const made = await (await import("./people")).createFarm(canvas);
        if (over) return made.dispose();
        people = made;
        fit();
        stage.after(canvas);
        box.setAttribute("data-3d", "");
        play();
      } catch {
        stop(); // no 3D here: the still is already in place
      }
    };

    // everything moves only while someone can see it
    const watch = new IntersectionObserver((all) => {
      seen = all.at(-1)!.isIntersecting;
      box.toggleAttribute("data-live", seen);
      play();
    });
    const near = new IntersectionObserver((all) => {
      if (!all.at(-1)!.isIntersecting) return;
      near.disconnect();
      void load();
    }, { rootMargin: "700px 0px" });
    const size = new ResizeObserver(fit);

    watch.observe(box);
    size.observe(box);
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!saveData && !matchMedia("(prefers-reduced-motion: reduce)").matches) near.observe(box);
    return () => { watch.disconnect(); near.disconnect(); size.disconnect(); stop(); };
  }, []);

  const layer = { width: 2880, height: 1440, sizes: "(max-width: 68rem) 68rem, 100vw" };
  return (
    <section className="farm" id="farm" data-section="farm">
      <div className="wrap farm-head" data-rise>
        <h2>From the farm to your bottle</h2>
        <div>
          <p className="lead">Every blend starts with something that grew: ripe fruit, fresh roots, green leaves.</p>
          <a className="button quiet" href="#blends">Choose your bottles</a>
        </div>
      </div>
      <div
        className="farm-scene" ref={scene} role="img"
        aria-label="A juice farm at sunrise. People pick pineapples, beetroots and leaves and load watermelons onto a belt, a red tractor pulls a trailer of fruit, and a press fills bottles with juice."
      >
        <div className="farm-stage">
          <Image src="/farm/land.webp" alt="" {...layer} />
          <div className="farm-tractor">
            <Image src="/farm/trailer.webp" alt="" width={740} height={440} sizes="24rem" />
            <Image src="/farm/tractor-red.webp" alt="" width={640} height={520} sizes="20rem" />
            {["rear", "front", "trailer"].map((w) => <Image key={w} className={`wheel-${w}`} src="/farm/wheel.webp" alt="" width={320} height={320} sizes="10rem" />)}
            <Image className="farm-driver" src="/farm/driver.webp" alt="" width={400} height={300} sizes="13rem" />
          </div>
          <Image src="/farm/crops.webp" alt="" {...layer} />
          <Image className="farm-crew" src="/farm/crew.webp" alt="" {...layer} />
        </div>
      </div>
    </section>
  );
}
