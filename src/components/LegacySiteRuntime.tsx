"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { loadTurnstileApi } from "@/lib/turnstile-client";
import type { PublicTurnstileConfig } from "@/lib/turnstile";

declare global {
  interface Window {
    toggleReviewExpand?: (btn: HTMLElement) => void;
    __gamCleanup?: () => void;
  }
}

export function LegacySiteRuntime({ turnstile }: { turnstile?: PublicTurnstileConfig }) {
  const pathname = usePathname();
  const turnstileEnabled = Boolean(turnstile?.enabled && turnstile?.siteKey);
  const turnstileSiteKey = turnstile?.siteKey || "";
  const turnstileTheme = turnstile?.theme || "light";

  useEffect(() => {
    if (window.__gamCleanup) {
      window.__gamCleanup();
      window.__gamCleanup = undefined;
    }

    const cleanups: Array<() => void> = [];
    const addListener = <K extends keyof WindowEventMap>(
      target: EventTarget,
      type: K | string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions
    ) => {
      target.addEventListener(type, listener, options);
      cleanups.push(() => target.removeEventListener(type, listener, options));
    };

    // 0. Date min lock & form interception to /api/leads
    const todayDateStr = new Date().toISOString().split("T")[0];
    document.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach((input) => {
      input.min = todayDateStr;
    });

    document.querySelectorAll<HTMLFormElement>('form:not([data-native-submit="1"])').forEach((form) => {
      const method = (form.getAttribute("method") || "").toUpperCase();
      if (method !== "POST") return;
      if (form.getAttribute("data-legacy-bound") === "1") return;
      form.setAttribute("data-legacy-bound", "1");
      cleanups.push(() => form.removeAttribute("data-legacy-bound"));

      const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"], input[type="submit"]');
      let widgetId: string | null = null;
      let widgetWrap: HTMLDivElement | null = null;

      if (turnstileEnabled && turnstileSiteKey) {
        widgetWrap = document.createElement("div");
        widgetWrap.className = "gam-turnstile-wrap";
        widgetWrap.style.cssText = "grid-column: 1 / -1; width: 100%; margin: 6px 0 4px;";
        if (submitBtn && submitBtn.parentElement === form) {
          form.insertBefore(widgetWrap, submitBtn);
        } else {
          form.appendChild(widgetWrap);
        }

        let cancelled = false;
        loadTurnstileApi()
          .then((api) => {
            if (cancelled || !widgetWrap) return;
            widgetId = api.render(widgetWrap, {
              sitekey: turnstileSiteKey,
              theme: turnstileTheme,
              size: "flexible",
            });
          })
          .catch(() => {
            // Non-fatal script load fallback
          });

        cleanups.push(() => {
          cancelled = true;
          if (widgetId && window.turnstile) {
            try {
              window.turnstile.remove(widgetId);
            } catch {
              // ignore cleanup errors
            }
          }
          widgetWrap?.remove();
        });
      }

      const handleSubmit = async (e: Event) => {
        e.preventDefault();
        const originalText = submitBtn ? submitBtn.textContent : "";
        let statusBox = form.querySelector<HTMLDivElement>(".gam-form-status");
        if (!statusBox) {
          statusBox = document.createElement("div");
          statusBox.className = "gam-form-status";
          statusBox.setAttribute("role", "status");
          statusBox.setAttribute("aria-live", "polite");
          statusBox.style.cssText =
            "grid-column: 1 / -1; margin-top: 10px; padding: 12px 14px; border-radius: 10px; font-size: 0.9rem; font-weight: 500;";
          form.appendChild(statusBox);
        }

        const fd = new FormData(form);
        if (turnstileEnabled && turnstileSiteKey) {
          const cfToken = String(fd.get("cf-turnstile-response") || "").trim();
          if (!cfToken) {
            statusBox.style.background = "#FEF2F2";
            statusBox.style.color = "#991B1B";
            statusBox.style.border = "1px solid #FECACA";
            statusBox.textContent = "Please complete the security check before submitting.";
            return;
          }
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          if (submitBtn.tagName === "BUTTON") submitBtn.textContent = "Sending...";
        }

        try {
          fd.set("pageRoute", pathname || "/");
          if (!fd.get("source")) {
            fd.set("source", pathname === "/contact-us" ? "contact-us" : pathname === "/get-a-free-quote" ? "get-a-free-quote" : `page:${pathname}`);
          }
          const res = await fetch("/api/leads", { method: "POST", body: fd });
          const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
          if (res.ok && data.ok) {
            statusBox.style.background = "#ECFDF5";
            statusBox.style.color = "#065F46";
            statusBox.style.border = "1px solid #A7F3D0";
            statusBox.textContent = data.message || "Thank you! Your request has been submitted.";
            form.reset();
          } else {
            statusBox.style.background = "#FEF2F2";
            statusBox.style.color = "#991B1B";
            statusBox.style.border = "1px solid #FECACA";
            statusBox.textContent = data.error || "Please check your details and try again.";
          }
        } catch {
          statusBox.style.background = "#FEF2F2";
          statusBox.style.color = "#991B1B";
          statusBox.style.border = "1px solid #FECACA";
          statusBox.textContent = "Network error. Please call us at +1 (639) 554-4990.";
        } finally {
          if (widgetId && window.turnstile) {
            try {
              window.turnstile.reset(widgetId);
            } catch {
              // ignore reset error
            }
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            if (submitBtn.tagName === "BUTTON" && originalText) submitBtn.textContent = originalText;
          }
        }
      };

      addListener(form, "submit", handleSubmit);
    });

    // 1. Scroll progress bar
    let progressBar = document.getElementById("scroll-progress");
    if (!progressBar) {
      progressBar = document.createElement("div");
      progressBar.id = "scroll-progress";
      progressBar.className = "scroll-progress-line";
      progressBar.style.position = "fixed";
      progressBar.style.pointerEvents = "none";
      document.body.appendChild(progressBar);
    }
    let progressTicking = false;
    const onScrollProgress = () => {
      if (!progressTicking) {
        window.requestAnimationFrame(() => {
          const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
          const progress = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;
          if (progressBar) progressBar.style.width = `${progress}%`;
          progressTicking = false;
        });
        progressTicking = true;
      }
    };
    addListener(window, "scroll", onScrollProgress, { passive: true });
    onScrollProgress();

    // 2. Scroll reveal animations
    const revealElements = document.querySelectorAll(".reveal-on-scroll");
    if ("IntersectionObserver" in window && revealElements.length > 0) {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.01, rootMargin: "120px 0px 120px 0px" }
      );
      revealElements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 120) {
          el.classList.add("is-revealed");
        } else {
          revealObserver.observe(el);
        }
      });
      cleanups.push(() => revealObserver.disconnect());
    } else {
      revealElements.forEach((el) => el.classList.add("is-revealed"));
    }

    // 3. Number counters
    const counters = document.querySelectorAll<HTMLElement>("[data-count]");
    if (counters.length > 0) {
      let countersAnimated = false;
      const animateCounters = () => {
        counters.forEach((counter) => {
          const target = parseInt(counter.getAttribute("data-count") || "0", 10);
          const suffix = counter.getAttribute("data-suffix") || "";
          const duration = 1600;
          const startTime = performance.now();
          const updateCounter = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeOut = 1 - Math.pow(1 - progress, 3);
            counter.textContent = Math.floor(easeOut * target).toLocaleString() + suffix;
            if (progress < 1) requestAnimationFrame(updateCounter);
            else counter.textContent = target.toLocaleString() + suffix;
          };
          requestAnimationFrame(updateCounter);
        });
      };
      const counterSection = document.querySelector(".stats-ribbon-section");
      if (counterSection && "IntersectionObserver" in window) {
        const co = new IntersectionObserver(
          (entries) => {
            if (entries[0].isIntersecting && !countersAnimated) {
              countersAnimated = true;
              animateCounters();
            }
          },
          { threshold: 0.3 }
        );
        co.observe(counterSection);
        cleanups.push(() => co.disconnect());
      } else {
        animateCounters();
      }
    }

    // 4. Interactive Move Cost & Size Estimator
    const sizeBtns = document.querySelectorAll<HTMLElement>(".calc-size-btn");
    const distanceSlider = document.getElementById("calcDistance") as HTMLInputElement | null;
    const distanceDisplay = document.getElementById("calcDistanceVal");
    const truckDisplay = document.getElementById("calcTruckSize");
    const crewDisplay = document.getElementById("calcCrewSize");
    const hoursDisplay = document.getElementById("calcHours");
    const costDisplay = document.getElementById("calcCostRange");

    const sizeProfiles: Record<string, { truck: string; crew: string; baseHours: number; baseCost: number }> = {
      studio: { truck: "16 ft Cube Truck", crew: "2 Professional Movers", baseHours: 3, baseCost: 350 },
      "1bed": { truck: "20 ft Clean Freight", crew: "2 - 3 Movers", baseHours: 4, baseCost: 450 },
      "2bed": { truck: "24 ft Padded Fleet", crew: "3 Dedicated Movers", baseHours: 5, baseCost: 650 },
      "3bed": { truck: "26 ft High-Cube", crew: "3 - 4 Movers + Lead", baseHours: 7, baseCost: 950 },
      "4bed": { truck: "28 ft Interstate Semi", crew: "4 - 5 Movers + Lead", baseHours: 9, baseCost: 1350 },
      office: { truck: "Dedicated Commercial Rig", crew: "Full Commercial Logistics Team", baseHours: 10, baseCost: 1600 },
    };

    const updateCalculator = () => {
      if (!distanceSlider) return;
      const distanceKm = parseInt(distanceSlider.value, 10);
      let distLabel = `${distanceKm} km (Local Regina Area)`;
      if (distanceKm > 50 && distanceKm <= 350) distLabel = `${distanceKm} km (Saskatchewan Corridor)`;
      else if (distanceKm > 350 && distanceKm <= 900) distLabel = `${distanceKm} km (Alberta Interprovincial)`;
      else if (distanceKm > 900) distLabel = `${distanceKm} km (Cross-Country Long Haul)`;
      if (distanceDisplay) distanceDisplay.textContent = distLabel;

      const activeBtn = document.querySelector(".calc-size-btn.active");
      const profileKey = activeBtn?.getAttribute("data-profile") || "2bed";
      const profile = sizeProfiles[profileKey] || sizeProfiles["2bed"];
      if (truckDisplay) truckDisplay.textContent = profile.truck;
      if (crewDisplay) crewDisplay.textContent = profile.crew;

      let hours = profile.baseHours;
      if (distanceKm > 50) hours += Math.round(distanceKm / 80);
      if (hoursDisplay) hoursDisplay.textContent = `${hours} - ${hours + 2} hrs`;

      const distanceCost = distanceKm <= 30 ? 0 : distanceKm * 1.35;
      const lowEst = Math.round((profile.baseCost + distanceCost) * 0.95);
      const highEst = Math.round((profile.baseCost + distanceCost) * 1.15);
      if (costDisplay) costDisplay.textContent = `$${lowEst.toLocaleString()} - $${highEst.toLocaleString()} CAD`;
    };

    sizeBtns.forEach((btn) => {
      addListener(btn, "click", () => {
        sizeBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        updateCalculator();
      });
    });
    if (distanceSlider) {
      addListener(distanceSlider, "input", updateCalculator);
      updateCalculator();
    }

    // 5. 4-Step Move Journey Stepper
    const stepItems = document.querySelectorAll(".journey-step-item");
    const journeyProgressLine = document.getElementById("journeyProgressFill");
    stepItems.forEach((item, index) => {
      addListener(item, "click", () => {
        stepItems.forEach((si) => si.classList.remove("active"));
        item.classList.add("active");
        if (journeyProgressLine && stepItems.length > 1) {
          journeyProgressLine.style.width = `${(index / (stepItems.length - 1)) * 100}%`;
        }
      });
    });

    // 6. Route Explorer
    const routeTabs = document.querySelectorAll<HTMLElement>(".route-tab-pill");
    const routeData: Record<
      string,
      { title: string; hwy: string; dist: string; time: string; label: string; cx: number; cy: number; path: string }
    > = {
      regina: {
        title: "Regina & Southern Saskatchewan",
        hwy: "Saskatchewan Hwy 1 & Ring Road",
        dist: "Same-Day Local Radius",
        time: "Same-Day Direct Delivery",
        label: "Saskatchewan Wide",
        cx: 480,
        cy: 80,
        path: "M 60 170 C 160 170, 240 70, 480 80",
      },
      alberta: {
        title: "Alberta Express (Calgary & Edmonton)",
        hwy: "Trans-Canada Hwy 1 West",
        dist: "750 km &bull; Dedicated Direct Transit",
        time: "Next-Day Delivery Available",
        label: "Calgary / Edmonton",
        cx: 460,
        cy: 50,
        path: "M 60 170 C 150 160, 250 40, 460 50",
      },
      pacific: {
        title: "Pacific Corridor (Vancouver & BC)",
        hwy: "Hwy 1 via Coquihalla Mountain Pass",
        dist: "1,720 km &bull; Insured Long-Haul",
        time: "3 - 5 Business Days Guaranteed",
        label: "Vancouver, BC",
        cx: 500,
        cy: 110,
        path: "M 60 170 C 180 180, 320 100, 500 110",
      },
      east: {
        title: "Eastern Express (Winnipeg & Toronto)",
        hwy: "Trans-Canada Hwy East / Hwy 17",
        dist: "570 km - 2,550 km Direct Logistics",
        time: "2 - 6 Business Days Guaranteed",
        label: "Winnipeg / Toronto",
        cx: 470,
        cy: 140,
        path: "M 60 170 C 180 150, 300 150, 470 140",
      },
    };
    routeTabs.forEach((tab) => {
      addListener(tab, "click", () => {
        routeTabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        const key = tab.getAttribute("data-route") || "";
        const data = routeData[key];
        if (!data) return;
        const rTitle = document.getElementById("routeTitle");
        const rHwy = document.getElementById("routeHwy");
        const rDist = document.getElementById("routeDist");
        const rTime = document.getElementById("routeTime");
        const rDot = document.getElementById("svgDestDot");
        const rNode = document.getElementById("svgDestNode");
        const rLabel = document.getElementById("svgDestLabel");
        const rPath = document.getElementById("svgHighwayPath");
        if (rTitle) rTitle.textContent = data.title;
        if (rHwy) rHwy.innerHTML = data.hwy;
        if (rDist) rDist.innerHTML = data.dist;
        if (rTime) rTime.innerHTML = data.time;
        if (rLabel) rLabel.textContent = data.label;
        if (rNode && rDot && rPath && rLabel) {
          rNode.setAttribute("cx", String(data.cx));
          rNode.setAttribute("cy", String(data.cy));
          rDot.setAttribute("cx", String(data.cx));
          rDot.setAttribute("cy", String(data.cy));
          rLabel.setAttribute("x", String(data.cx));
          rLabel.setAttribute("y", String(data.cy + 35));
          rPath.setAttribute("d", data.path);
        }
      });
    });

    // 7. Home & About FAQ accordion rows
    const bindAccordionGroup = (rowSel: string, triggerSel: string, drawerSel: string) => {
      const rows = document.querySelectorAll(rowSel);
      rows.forEach((row) => {
        const trigger = row.querySelector<HTMLElement>(triggerSel);
        const drawer = row.querySelector<HTMLElement>(drawerSel);
        if (!trigger || !drawer) return;
        if (row.classList.contains("active")) {
          drawer.style.maxHeight = `${drawer.scrollHeight}px`;
        }
        addListener(trigger, "click", () => {
          const isActive = row.classList.contains("active");
          rows.forEach((other) => {
            other.classList.remove("active");
            other.querySelector(triggerSel)?.setAttribute("aria-expanded", "false");
            const od = other.querySelector<HTMLElement>(drawerSel);
            if (od) od.style.maxHeight = "";
          });
          if (!isActive) {
            row.classList.add("active");
            trigger.setAttribute("aria-expanded", "true");
            drawer.style.maxHeight = `${drawer.scrollHeight}px`;
          }
        });
      });
    };
    bindAccordionGroup(".faq-item-row", ".faq-trigger-btn", ".faq-body-drawer");
    bindAccordionGroup(".about-faq-item", ".about-faq-trigger", ".about-faq-drawer");

    // 8. Sticky header & Mobile drawer
    const header = document.querySelector(".site-header");
    if (header) {
      let headerTicking = false;
      const updateHeader = () => {
        header.classList.toggle("scrolled", window.scrollY > 20);
        headerTicking = false;
      };
      addListener(
        window,
        "scroll",
        () => {
          if (!headerTicking) {
            window.requestAnimationFrame(updateHeader);
            headerTicking = true;
          }
        },
        { passive: true }
      );
      updateHeader();
    }

    const toggleBtn = document.querySelector(".mobile-nav-toggle");
    const drawer = document.querySelector(".mobile-drawer");
    const overlay = document.querySelector(".mobile-overlay");
    const drawerCloseBtn = document.querySelector(".mobile-drawer-close");

    const closeMobileMenu = () => {
      toggleBtn?.classList.remove("open");
      drawer?.classList.remove("open");
      overlay?.classList.remove("open");
      document.body.style.overflow = "";
    };
    const openMobileMenu = () => {
      toggleBtn?.classList.add("open");
      drawer?.classList.add("open");
      overlay?.classList.add("open");
      document.body.style.overflow = "hidden";
    };
    closeMobileMenu();

    if (toggleBtn) {
      addListener(toggleBtn, "click", () => {
        if (drawer?.classList.contains("open")) closeMobileMenu();
        else openMobileMenu();
      });
    }
    if (overlay) addListener(overlay, "click", closeMobileMenu);
    if (drawerCloseBtn) addListener(drawerCloseBtn, "click", closeMobileMenu);

    document.querySelectorAll(".mobile-has-submenu > .mobile-link-row").forEach((row) => {
      addListener(row, "click", (e) => {
        const parent = row.closest(".mobile-has-submenu");
        const submenu = parent?.querySelector(".mobile-submenu");
        if (submenu) {
          e.preventDefault();
          const isOpen = submenu.classList.contains("open");
          document.querySelectorAll(".mobile-submenu").forEach((sm) => sm.classList.remove("open"));
          if (!isOpen) submenu.classList.add("open");
        }
      });
    });

    // 9. Reviews carousel
    const carousel = document.getElementById("reviewsCarousel");
    if (carousel) {
      const track = document.getElementById("reviewsTrack");
      const prevBtn = document.getElementById("reviewsPrevBtn");
      const nextBtn = document.getElementById("reviewsNextBtn");
      const dotsContainer = document.getElementById("reviewsDots");
      if (track) {
        const slides = Array.from(track.querySelectorAll<HTMLElement>(".reviews-carousel-slide"));
        let currentIndex = 0;
        let autoPlayTimer: ReturnType<typeof setInterval> | null = null;
        let cachedStep = 0;

        const getItemsPerView = () => (window.innerWidth <= 640 ? 1 : window.innerWidth <= 991 ? 2 : 3);
        const getMaxIndex = () => Math.max(0, slides.length - getItemsPerView());
        const measureStep = () => {
          const first = slides[0];
          if (first) {
            const gap = parseFloat(window.getComputedStyle(track).gap) || 20;
            cachedStep = first.getBoundingClientRect().width + gap;
          }
        };
        const goToSlide = (index: number) => {
          const maxIdx = getMaxIndex();
          if (maxIdx <= 0) {
            track.style.transform = "translate3d(0,0,0)";
            return;
          }
          currentIndex = Math.max(0, Math.min(index, maxIdx));
          if (cachedStep <= 0) measureStep();
          if (cachedStep > 0) {
            track.style.transform = `translate3d(-${currentIndex * cachedStep}px, 0, 0)`;
          }
          dotsContainer?.querySelectorAll(".carousel-dot").forEach((d, idx) => {
            d.classList.toggle("active", idx === currentIndex);
          });
        };
        const updateDots = () => {
          if (!dotsContainer) return;
          dotsContainer.innerHTML = "";
          const totalSteps = getMaxIndex() + 1;
          if (totalSteps <= 1) {
            dotsContainer.style.display = "none";
            return;
          }
          dotsContainer.style.display = "flex";
          for (let i = 0; i < totalSteps; i++) {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.className = `carousel-dot ${i === currentIndex ? "active" : ""}`;
            dot.setAttribute("aria-label", `Go to review slide ${i + 1}`);
            dot.addEventListener("click", (e) => {
              e.preventDefault();
              goToSlide(i);
            });
            dotsContainer.appendChild(dot);
          }
        };

        if (prevBtn) {
          prevBtn.removeAttribute("disabled");
          addListener(prevBtn, "click", (e) => {
            e.preventDefault();
            goToSlide(currentIndex > 0 ? currentIndex - 1 : getMaxIndex());
          });
        }
        if (nextBtn) {
          nextBtn.removeAttribute("disabled");
          addListener(nextBtn, "click", (e) => {
            e.preventDefault();
            goToSlide(currentIndex < getMaxIndex() ? currentIndex + 1 : 0);
          });
        }
        autoPlayTimer = setInterval(() => {
          const maxIdx = getMaxIndex();
          if (maxIdx > 0) goToSlide(currentIndex >= maxIdx ? 0 : currentIndex + 1);
        }, 5000);
        cleanups.push(() => {
          if (autoPlayTimer) clearInterval(autoPlayTimer);
        });
        addListener(
          window,
          "resize",
          () => {
            measureStep();
            updateDots();
            goToSlide(currentIndex);
          },
          { passive: true }
        );
        measureStep();
        updateDots();
        goToSlide(0);
      }
    }

    window.toggleReviewExpand = (btn: HTMLElement) => {
      const quoteBox = btn.closest(".review-quote-box") || btn.closest(".review-card-item");
      const contentBody = quoteBox?.querySelector(".review-content-body");
      if (!contentBody) return;
      const isExpanded = btn.classList.contains("expanded");
      contentBody.textContent = isExpanded
        ? contentBody.getAttribute("data-short") || ""
        : contentBody.getAttribute("data-full") || "";
      btn.textContent = isExpanded ? "Read More" : "Read Less";
      btn.classList.toggle("expanded", !isExpanded);
    };

    window.__gamCleanup = () => {
      cleanups.forEach((fn) => fn());
    };

    return () => {
      if (window.__gamCleanup) {
        window.__gamCleanup();
        window.__gamCleanup = undefined;
      }
    };
  }, [pathname, turnstileEnabled, turnstileSiteKey, turnstileTheme]);

  return null;
}
