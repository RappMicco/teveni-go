import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

// Mga animation ng landing page (GSAP). Markahan lang ang mga element:
//   data-hero="item"     → isa-isang lilitaw sa hero (badge, subtitle, buttons)
//   data-hero="title"    → ang malaking pamagat, salita por salita
//   data-hero="visual"   → ang kahon ng 3D/larawan
//   data-hero="parallax" → bahagyang gumagalaw habang nag-i-scroll
//   data-reveal          → lilitaw pag-scroll (paakyat)
//   data-reveal="stagger"→ ang mga anak nito ay isa-isang lilitaw
//   data-reveal="image"  → parang binubuksang kurtina
//
// ready: hintayin ang settings bago simulan, para may laman na ang pamagat.
export const useLandingMotion = (scope, ready) => {
  useGSAP(
    () => {
      if (!ready) return;
      const mm = gsap.matchMedia();

      // Kapag naka-"reduce motion" ang device: ipakita agad lahat, walang galaw
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set("[data-hero]", { autoAlpha: 1 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // ---------- HERO: tuloy-tuloy na pagpasok ----------
        const title = scope.current.querySelector('[data-hero="title"]');
        const words = SplitText.create(title, { type: "words", mask: "words" }).words;

        gsap.set("[data-hero]", { autoAlpha: 1 }); // alisin ang "invisible" bago mag-animate
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from('[data-hero="visual"]', {
            autoAlpha: 0,
            scale: 0.9,
            rotate: -3,
            duration: 1.1,
            ease: "back.out(1.4)",
          })
          .from(words, { yPercent: 110, duration: 0.8, stagger: 0.06 }, 0.1)
          .from('[data-hero="item"]', { autoAlpha: 0, y: 24, duration: 0.7, stagger: 0.12 }, 0.35);

        // Ang background na larawan ay bahagyang gumagalaw habang nag-i-scroll
        gsap.to('[data-hero="parallax"]', {
          yPercent: 12,
          ease: "none",
          scrollTrigger: { trigger: '[data-hero="visual"]', start: "top top", scrub: true },
        });

        // ---------- MGA SECTION: lilitaw pag-scroll ----------
        gsap.utils.toArray("[data-reveal]").forEach((el) => {
          const type = el.dataset.reveal;
          const scrollTrigger = { trigger: el, start: "top 85%", once: true };

          if (type === "stagger") {
            gsap.from(el.children, {
              autoAlpha: 0,
              y: 40,
              duration: 0.7,
              stagger: 0.12,
              ease: "power3.out",
              scrollTrigger,
            });
          } else if (type === "image") {
            gsap.from(el, {
              clipPath: "inset(0% 100% 0% 0% round 24px)",
              scale: 1.08,
              duration: 1.2,
              ease: "power4.out",
              scrollTrigger,
            });
          } else {
            gsap.from(el, {
              autoAlpha: 0,
              y: 40,
              duration: 0.8,
              ease: "power3.out",
              scrollTrigger,
            });
          }
        });

        // Kapag humaba ang page (hal. dumating na ang mga produkto), i-update ang posisyon ng mga trigger
        let frame = 0;
        const observer = new ResizeObserver(() => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => ScrollTrigger.refresh());
        });
        observer.observe(scope.current);
        return () => {
          cancelAnimationFrame(frame);
          observer.disconnect();
        };
      });
    },
    { scope, dependencies: [ready] },
  );
};
