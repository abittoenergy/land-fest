import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import type { RefObject } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const EASE_OUT = "expo.out";

/**
 * All of the page's motion lives here so the components stay declarative.
 * - Everything is scoped to `root` and reverted by useGSAP on unmount.
 * - Nothing runs under prefers-reduced-motion (CSS shows the final state).
 * - Pointer effects only run on devices with a real hover pointer.
 */
export function useFestAnimations(root: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          fine: "(hover: hover) and (pointer: fine)",
        },
        (ctx) => {
          const { motion, fine } = ctx.conditions as { motion: boolean; fine: boolean };
          if (!motion) return;

          const cleanups: Array<() => void> = [];
          const listen = <K extends keyof HTMLElementEventMap>(
            el: HTMLElement,
            type: K,
            fn: (e: HTMLElementEventMap[K]) => void,
          ) => {
            el.addEventListener(type, fn as EventListener);
            cleanups.push(() => el.removeEventListener(type, fn as EventListener));
          };

          const q = gsap.utils.selector(root);
          const $ = (sel: string) => q(sel) as HTMLElement[];

          /* ------------------------------------------------------------
             0. Hide hero pieces *before first paint* so there's no flash
             ------------------------------------------------------------ */
          const nav = $(".nav")[0];
          gsap.set($(".eyebrow")[0], { autoAlpha: 0, y: 16 });
          gsap.set($(".hero__sub"), { autoAlpha: 0, y: 24 });
          gsap.set($(".pick"), { autoAlpha: 0, y: 60, scale: 0.96 });
          gsap.set($(".chips .chip"), { autoAlpha: 0, y: 20 });

          /* ------------------------------------------------------------
             1. Hero intro
             ------------------------------------------------------------ */
          const glow = $(".glow")[0];
          gsap.set(glow, { scale: 1.1 });
          const intro = gsap.timeline({ defaults: { ease: EASE_OUT } });
          intro
            .from(nav, { yPercent: -160, autoAlpha: 0, duration: 1.1 }, 0.1)
            .from(glow, { autoAlpha: 0, scale: 1.45, duration: 2.4, ease: "power3.out" }, 0)
            .to($(".eyebrow")[0], { autoAlpha: 1, y: 0, duration: 0.9 }, 0.3)
            .to($(".hero__sub"), { autoAlpha: 1, y: 0, duration: 1 }, 1.0)
            .to($(".pick"), { autoAlpha: 1, y: 0, scale: 1, duration: 1.2 }, 1.1)
            .to($(".chips .chip"), { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08 }, 1.5);

          // Headline: chars rise out of a mask. Wait for the webfont so line
          // breaks are measured on real glyphs; the title stays hidden until then.
          const title = $(".hero__title")[0];
          let split: SplitText | undefined;
          let disposed = false;
          let played = false;
          document.fonts.ready.then(() => {
            if (disposed) return;
            split = SplitText.create($(".hero__title .line"), {
              type: "lines,chars",
              mask: "lines",
              charsClass: "ch",
              autoSplit: true,
              onSplit: (self) => {
                gsap.set(title, { autoAlpha: 1 });
                if (played) return; // don't replay when the width changes
                played = true;
                return gsap.from(self.chars, {
                  yPercent: 118,
                  rotate: 7,
                  duration: 1.25,
                  ease: EASE_OUT,
                  stagger: { each: 0.035, from: "start" },
                  delay: 0.2,
                });
              },
            });
          });
          cleanups.push(() => {
            disposed = true;
            split?.revert();
          });

          /* ------------------------------------------------------------
             2. Scroll progress bar + nav that tucks away while scrolling down
             ------------------------------------------------------------ */
          gsap.to($(".progress"), {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
          });

          const navHeight = () => (nav?.offsetHeight ?? 70) + 40;
          ScrollTrigger.create({
            start: 0,
            end: "max",
            onUpdate: (self) => {
              const menuOpen = nav?.querySelector(".nav__burger[aria-expanded='true']");
              const hide = self.direction === 1 && self.scroll() > 500 && !menuOpen;
              gsap.to(nav, {
                y: hide ? -navHeight() : 0,
                duration: 0.55,
                ease: "power3.out",
                overwrite: "auto",
              });
            },
          });

          /* ------------------------------------------------------------
             3. Hero parallax: glow drifts, content eases out on scroll
             ------------------------------------------------------------ */
          gsap.to($(".hero__inner"), {
            yPercent: -8,
            autoAlpha: 0.15,
            ease: "none",
            scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
          });
          gsap.to(glow, {
            yPercent: 18,
            ease: "none",
            scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
          });

          if (fine) {
            const hero = $(".hero")[0];
            const gx = gsap.quickTo(glow, "x", { duration: 1.4, ease: "power3.out" });
            const gy = gsap.quickTo(glow, "y", { duration: 1.4, ease: "power3.out" });
            const tx = gsap.quickTo($(".hero__title")[0], "x", { duration: 1.1, ease: "power3.out" });
            const ty = gsap.quickTo($(".hero__title")[0], "y", { duration: 1.1, ease: "power3.out" });
            const onMove = (e: PointerEvent) => {
              const nx = e.clientX / window.innerWidth - 0.5;
              const ny = e.clientY / window.innerHeight - 0.5;
              gx(nx * -60);
              gy(ny * -40);
              tx(nx * 14);
              ty(ny * 10);
            };
            listen(hero, "pointermove", onMove);
          }

          /* ------------------------------------------------------------
             4. Reveals (replaces the old IntersectionObserver)
             ------------------------------------------------------------ */
          // CSS gives `.reveal` an opacity-0 start; GSAP owns the rest
          gsap.set($(".reveal"), { y: 40 });
          ScrollTrigger.batch($(".reveal"), {
            start: "top 90%",
            once: true,
            onEnter: (els) =>
              gsap.to(els, {
                autoAlpha: 1,
                y: 0,
                duration: 1.1,
                ease: EASE_OUT,
                stagger: 0.12,
                overwrite: "auto", // `true` would also kill other tweens on the same element
                onComplete: () => {
                  gsap.set(els, { clearProps: "transform" });
                },
              }),
          });

          // Section titles wipe up from a clip
          $(".section__title, .reg__side .display").forEach((el) => {
            gsap.from(el, {
              clipPath: "inset(0 0 100% 0)",
              yPercent: 35,
              duration: 1.2,
              ease: EASE_OUT,
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            });
          });

          /* ------------------------------------------------------------
             5. Marquee: reacts to scroll speed and direction
             ------------------------------------------------------------ */
          const track = $(".marquee__track")[0];
          const loop = gsap.to(track, { xPercent: -50, ease: "none", duration: 34, repeat: -1 });
          ScrollTrigger.create({
            start: 0,
            end: "max",
            onUpdate: (self) => {
              const v = self.getVelocity();
              loop.timeScale(self.direction * Math.min(1 + Math.abs(v) / 320, 8));
              gsap.to(loop, { timeScale: 1, duration: 1.1, delay: 0.1, ease: "power2.out", overwrite: true });
              gsap.to(track, {
                skewX: gsap.utils.clamp(-14, 14, v / -260),
                duration: 0.25,
                overwrite: "auto",
                onComplete: () => {
                  gsap.to(track, { skewX: 0, duration: 0.9, ease: "power3.out", overwrite: "auto" });
                },
              });
            },
          });
          gsap.from($(".marquee")[0], {
            rotate: 3,
            yPercent: 40,
            autoAlpha: 0,
            duration: 1.2,
            ease: EASE_OUT,
            scrollTrigger: { trigger: ".marquee-wrap", start: "top 95%", once: true },
          });

          /* ------------------------------------------------------------
             6. Count-ups (25% / 3 months)
             ------------------------------------------------------------ */
          $("[data-count]").forEach((el) => {
            const to = Number(el.dataset.count);
            const width = String(to).length;
            const state = { n: 0 };
            el.textContent = "0".repeat(width);
            gsap.to(state, {
              n: to,
              duration: 2.2,
              ease: "power3.out",
              onUpdate: () => {
                el.textContent = String(Math.round(state.n)).padStart(width, "0");
              },
              scrollTrigger: { trigger: el, start: "top 85%", once: true },
            });
          });

          /* ------------------------------------------------------------
             7. Prizes: float, scroll-in zoom, pointer tilt
             ------------------------------------------------------------ */
          const stage = $(".prizes__stage")[0];
          const prizeImg = $(".prizes__stage img")[0];
          if (stage && prizeImg) {
            gsap.to(prizeImg, {
              y: -12,
              rotate: 0.8,
              duration: 3.2,
              ease: "sine.inOut",
              yoyo: true,
              repeat: -1,
            });
            gsap.from(prizeImg, {
              scale: 0.82,
              duration: 1.6,
              ease: EASE_OUT,
              scrollTrigger: { trigger: stage, start: "top 85%", once: true },
            });
            if (fine) {
              const sx = gsap.quickTo(prizeImg, "x", { duration: 0.8, ease: "power3.out" });
              const sr = gsap.quickTo(prizeImg, "rotationY", { duration: 0.8, ease: "power3.out" });
              gsap.set(stage, { perspective: 900 });
              const move = (e: PointerEvent) => {
                const r = stage.getBoundingClientRect();
                const nx = (e.clientX - r.left) / r.width - 0.5;
                sx(nx * 24);
                sr(nx * 10);
              };
              const leave = () => {
                sx(0);
                sr(0);
              };
              listen(stage, "pointermove", move);
              listen(stage, "pointerleave", leave);
            }
          }
          gsap.from($(".prizes__list li"), {
            autoAlpha: 0,
            x: 30,
            duration: 0.8,
            ease: EASE_OUT,
            stagger: 0.07,
            scrollTrigger: { trigger: ".prizes__list", start: "top 75%", once: true },
          });

          /* ------------------------------------------------------------
             8. Audience cards, steps, venue, FAQ
             ------------------------------------------------------------ */
          $(".card").forEach((card) => {
            gsap.from(card.querySelectorAll("li"), {
              autoAlpha: 0,
              x: -24,
              duration: 0.8,
              ease: EASE_OUT,
              stagger: 0.12,
              scrollTrigger: { trigger: card, start: "top 60%", once: true },
            });
          });

          $(".step").forEach((step, i) => {
            gsap.to(step, {
              "--p": 1,
              duration: 1.4,
              ease: "power3.inOut",
              delay: i * 0.1,
              scrollTrigger: { trigger: step, start: "top 88%", once: true },
            });
            gsap.from(step.querySelector(".step__n"), {
              yPercent: 40,
              autoAlpha: 0,
              duration: 1,
              ease: EASE_OUT,
              delay: i * 0.1,
              scrollTrigger: { trigger: step, start: "top 88%", once: true },
            });
          });

          gsap.from($(".vrow"), {
            autoAlpha: 0,
            x: 60,
            duration: 1,
            ease: EASE_OUT,
            stagger: 0.12,
            scrollTrigger: { trigger: ".venue", start: "top 65%", once: true },
          });
          gsap.fromTo(
            $(".venue__big"),
            { yPercent: 12 },
            {
              yPercent: -10,
              ease: "none",
              scrollTrigger: { trigger: ".venue", start: "top bottom", end: "bottom top", scrub: true },
            },
          );

          gsap.from($(".faq details"), {
            autoAlpha: 0,
            y: 28,
            duration: 0.9,
            ease: EASE_OUT,
            stagger: 0.09,
            scrollTrigger: { trigger: ".faq", start: "top 85%", once: true },
          });

          /* ------------------------------------------------------------
             9. Footer wordmark rises into place
             ------------------------------------------------------------ */
          gsap.fromTo(
            $(".footer__word"),
            { yPercent: 55 },
            {
              yPercent: 0,
              ease: "none",
              scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true },
            },
          );

          /* ------------------------------------------------------------
             10. Pointer-only polish: magnetic buttons + card spotlight
             ------------------------------------------------------------ */
          if (fine) {
            $(".magnetic").forEach((btn) => {
              const bx = gsap.quickTo(btn, "x", { duration: 0.5, ease: "power3.out" });
              const by = gsap.quickTo(btn, "y", { duration: 0.5, ease: "power3.out" });
              const move = (e: PointerEvent) => {
                const r = btn.getBoundingClientRect();
                bx((e.clientX - (r.left + r.width / 2)) * 0.28);
                by((e.clientY - (r.top + r.height / 2)) * 0.4);
              };
              const leave = () => {
                bx(0);
                by(0);
              };
              listen(btn, "pointermove", move);
              listen(btn, "pointerleave", leave);
            });

            $(".spot").forEach((el) => {
              const move = (e: PointerEvent) => {
                const r = el.getBoundingClientRect();
                el.style.setProperty("--mx", `${e.clientX - r.left}px`);
                el.style.setProperty("--my", `${e.clientY - r.top}px`);
              };
              listen(el, "pointermove", move);
            });
          }

          // Fonts and images shift layout: re-measure every trigger once loaded
          const refresh = () => ScrollTrigger.refresh();
          window.addEventListener("load", refresh);
          cleanups.push(() => window.removeEventListener("load", refresh));
          document.fonts.ready.then(refresh);

          return () => cleanups.forEach((fn) => fn());
        },
      );

      return () => mm.revert();
    },
    { scope: root },
  );
}
