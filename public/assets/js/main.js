/**
 * GREEN APPLE MOVERS LTD. — MODERN INTERACTIVE ENGINE
 * Features:
 * - Dynamic Ambient Cursor Spotlight (Mouse Glow)
 * - 3D Card Physics & Magnetic Hover Tilt
 * - Scroll Progress Indicator
 * - Scroll-Triggered Reveal Animations (IntersectionObserver)
 * - Animated Number Counters (0 to Value on Scroll)
 * - Interactive Move Cost & Truck Size Estimator
 * - 4-Step Move Journey Interactive Stepper
 * - Live Dispatch Ticker Animation
 * - Interactive Route Explorer & SVG Highway Animator
 * - Interactive FAQ Accordion
 * - Sticky Header Elevation & Mobile Drawer
 */

document.addEventListener('DOMContentLoaded', () => {

  // =========================================================================
  // 0. UNIVERSAL FORM DEFENSE: ANTI-SPAM HONEYPOTS & PAST DATE LOCKING
  // =========================================================================
  const todayDateStr = new Date().toISOString().split('T')[0];
  document.querySelectorAll('input[type="date"]').forEach(input => {
    input.min = todayDateStr;
  });

  const pageLoadEpoch = Math.floor(Date.now() / 1000);
  document.querySelectorAll('form').forEach(form => {
    const method = (form.getAttribute('method') || '').toUpperCase();
    if (method === 'POST') {
      if (!form.querySelector('input[name="form_time"]')) {
        const timeInput = document.createElement('input');
        timeInput.type = 'hidden';
        timeInput.name = 'form_time';
        timeInput.value = pageLoadEpoch;
        form.appendChild(timeInput);
      }
      if (!form.querySelector('input[name="website_url"]')) {
        const honeypotWrap = document.createElement('div');
        honeypotWrap.style.cssText = 'display:none!important;position:absolute;left:-9999px;width:0;height:0;opacity:0;pointer-events:none;';
        honeypotWrap.setAttribute('aria-hidden', 'true');
        honeypotWrap.innerHTML = '<input type="text" name="website_url" tabindex="-1" autocomplete="off" value=""><input type="text" name="company_name_verify" tabindex="-1" autocomplete="off" value="">';
        form.appendChild(honeypotWrap);
      }

      if (window.CF_TURNSTILE_SITE_KEY) {
        let tsWrap = form.querySelector('.gam-turnstile-wrap');
        if (!tsWrap) {
          tsWrap = document.createElement('div');
          tsWrap.className = 'gam-turnstile-wrap';
          tsWrap.style.cssText = 'margin: 10px 0 6px; grid-column: 1 / -1; min-height: 65px;';
          const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
          if (submitBtn) {
            const btnParent = submitBtn.parentElement;
            if (btnParent && btnParent !== form && (btnParent.classList.contains('form-submit-cta') || btnParent.style.gridColumn)) {
              form.insertBefore(tsWrap, btnParent);
            } else {
              form.insertBefore(tsWrap, submitBtn);
            }
          } else {
            form.appendChild(tsWrap);
          }
        }

        form.addEventListener('submit', (e) => {
          const tsTokenInput = form.querySelector('input[name="cf-turnstile-response"]');
          if (!tsTokenInput || !tsTokenInput.value) {
            e.preventDefault();
            let errEl = form.querySelector('.gam-ts-error');
            if (!errEl) {
              errEl = document.createElement('div');
              errEl.className = 'gam-ts-error';
              errEl.style.cssText = 'color:#991B1B;background:#FEF2F2;border:1px solid #FECACA;border-radius:6px;padding:8px 12px;font-size:0.82rem;margin-top:6px;grid-column:1/-1;';
              tsWrap.parentNode.insertBefore(errEl, tsWrap.nextSibling);
            }
            errEl.textContent = 'Please complete the Cloudflare security check before submitting.';
          }
        });
      }
    }
  });

  if (window.CF_TURNSTILE_SITE_KEY) {
    const renderTurnstiles = () => {
      if (!window.turnstile || typeof window.turnstile.render !== 'function') return false;
      document.querySelectorAll('.gam-turnstile-wrap').forEach(el => {
        if (!el.getAttribute('data-ts-rendered')) {
          el.setAttribute('data-ts-rendered', '1');
          window.turnstile.render(el, {
            sitekey: window.CF_TURNSTILE_SITE_KEY,
            theme: 'light',
            callback: () => {
              const form = el.closest('form');
              const errEl = form ? form.querySelector('.gam-ts-error') : null;
              if (errEl) errEl.remove();
            }
          });
        }
      });
      return true;
    };

    if (!renderTurnstiles()) {
      let tsAttempts = 0;
      const tsTimer = setInterval(() => {
        tsAttempts++;
        if (renderTurnstiles() || tsAttempts > 40) {
          clearInterval(tsTimer);
        }
      }, 250);
    }
  }

  // =========================================================================
  // 1. DESKTOP-ONLY AMBIENT CURSOR GLOW & MOUSE PHYSICS (Disabled on Mobile)
  // =========================================================================
  const isFinePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (isFinePointer) {
    // 1A. Ambient Cursor Glow
    const cursorGlow = document.createElement('div');
    cursorGlow.id = 'cursor-glow';
    cursorGlow.className = 'cursor-glow-ambient';
    cursorGlow.style.position = 'fixed';
    cursorGlow.style.pointerEvents = 'none';
    cursorGlow.style.zIndex = '0';
    document.body.appendChild(cursorGlow);

    let mouseX = -600, mouseY = -600;
    let glowX = -600, glowY = -600;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    }, { passive: true });

    const renderGlow = () => {
      glowX += (mouseX - glowX) * 0.15;
      glowY += (mouseY - glowY) * 0.15;
      cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;
      requestAnimationFrame(renderGlow);
    };
    requestAnimationFrame(renderGlow);

    // 1B. Dynamic Card Spotlight (illuminates card border on hover)
    const spotlightCards = document.querySelectorAll('.spotlight-card, [data-tilt="true"], .bento-card, .estimator-grand-card, .commitment-modern-card, .review-card-item, .contact-micro-card');
    spotlightCards.forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
      }, { passive: true });
    });

    // 1C. 3D Magnetic Tilt Physics
    const tiltCards = document.querySelectorAll('[data-tilt="true"]');
    tiltCards.forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = ((y - centerY) / centerY) * -6;
        const rotateY = ((x - centerX) / centerX) * 6;
        card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
      }, { passive: true });

      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
      });
    });
  }

  // =========================================================================
  // 1D. SCROLL-LINKED PARALLAX ON BACKGROUND FLOATING VECTORS
  // =========================================================================
  const parallaxItems = document.querySelectorAll('[data-parallax]');
  if (parallaxItems.length > 0) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollY = window.scrollY;
          parallaxItems.forEach(item => {
            const speed = parseFloat(item.getAttribute('data-parallax') || '0.1');
            const offset = scrollY * speed;
            item.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
          });
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  // =========================================================================
  // 2. SCROLL PROGRESS INDICATOR (Throttled for Performance)
  // =========================================================================
  const progressBar = document.createElement('div');
  progressBar.id = 'scroll-progress';
  progressBar.className = 'scroll-progress-line';
  progressBar.style.position = 'fixed';
  progressBar.style.pointerEvents = 'none';
  document.body.appendChild(progressBar);

  let progressTicking = false;
  window.addEventListener('scroll', () => {
    if (!progressTicking) {
      window.requestAnimationFrame(() => {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = (totalHeight > 0) ? (window.scrollY / totalHeight) * 100 : 0;
        progressBar.style.width = `${progress}%`;
        progressTicking = false;
      });
      progressTicking = true;
    }
  }, { passive: true });


  // =========================================================================
  // 4. SCROLL REVEAL ANIMATIONS (IntersectionObserver)
  // =========================================================================
  const revealElements = document.querySelectorAll('.reveal-on-scroll');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealElements.forEach(el => revealObserver.observe(el));
  } else {
    revealElements.forEach(el => el.classList.add('is-revealed'));
  }


  // =========================================================================
  // 5. ANIMATED NUMBER COUNTERS (On Scroll Into View)
  // =========================================================================
  const counters = document.querySelectorAll('[data-count]');
  let countersAnimated = false;

  const animateCounters = () => {
    counters.forEach(counter => {
      const target = parseInt(counter.getAttribute('data-count'), 10);
      const suffix = counter.getAttribute('data-suffix') || '';
      const duration = 2000;
      const startTime = performance.now();

      const updateCounter = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Easing out cubic
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const currentVal = Math.floor(easeOut * target);
        counter.textContent = currentVal.toLocaleString() + suffix;

        if (progress < 1) {
          requestAnimationFrame(updateCounter);
        } else {
          counter.textContent = target.toLocaleString() + suffix;
        }
      };
      requestAnimationFrame(updateCounter);
    });
  };

  const counterSection = document.querySelector('.stats-ribbon-section');
  if (counterSection && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !countersAnimated) {
        countersAnimated = true;
        animateCounters();
      }
    }, { threshold: 0.3 });
    counterObserver.observe(counterSection);
  } else {
    animateCounters();
  }


  // =========================================================================
  // 6. INTERACTIVE MOVE COST & SIZE ESTIMATOR (Live Dynamic Calculator)
  // =========================================================================
  const sizeBtns = document.querySelectorAll('.calc-size-btn');
  const distanceSlider = document.getElementById('calcDistance');
  const distanceDisplay = document.getElementById('calcDistanceVal');
  const truckDisplay = document.getElementById('calcTruckSize');
  const crewDisplay = document.getElementById('calcCrewSize');
  const hoursDisplay = document.getElementById('calcHours');
  const costDisplay = document.getElementById('calcCostRange');

  let selectedSizeMultiplier = 1.0;
  let selectedSizeName = '2-Bedroom Home';

  const sizeProfiles = {
    'studio': { mult: 0.7, truck: '16 ft Cube Truck', crew: '2 Professional Movers', baseHours: 3, baseCost: 350 },
    '1bed':   { mult: 0.85, truck: '20 ft Clean Freight', crew: '2 - 3 Movers', baseHours: 4, baseCost: 450 },
    '2bed':   { mult: 1.0,  truck: '24 ft Padded Fleet', crew: '3 Dedicated Movers', baseHours: 5, baseCost: 650 },
    '3bed':   { mult: 1.4,  truck: '26 ft High-Cube', crew: '3 - 4 Movers + Lead', baseHours: 7, baseCost: 950 },
    '4bed':   { mult: 1.9,  truck: '28 ft Interstate Semi', crew: '4 - 5 Movers + Lead', baseHours: 9, baseCost: 1350 },
    'office': { mult: 2.2,  truck: 'Dedicated Commercial Rig', crew: 'Full Commercial Logistics Team', baseHours: 10, baseCost: 1600 }
  };

  const updateCalculator = () => {
    if (!distanceSlider) return;
    const distanceKm = parseInt(distanceSlider.value, 10);
    
    // Label display
    let distLabel = `${distanceKm} km (Local Regina Area)`;
    if (distanceKm > 50 && distanceKm <= 350) distLabel = `${distanceKm} km (Saskatchewan Corridor)`;
    else if (distanceKm > 350 && distanceKm <= 900) distLabel = `${distanceKm} km (Alberta Interprovincial)`;
    else if (distanceKm > 900) distLabel = `${distanceKm} km (Cross-Country Long Haul)`;
    if (distanceDisplay) distanceDisplay.textContent = distLabel;

    // Active size profile
    const activeBtn = document.querySelector('.calc-size-btn.active');
    const profileKey = activeBtn ? activeBtn.getAttribute('data-profile') : '2bed';
    const profile = sizeProfiles[profileKey] || sizeProfiles['2bed'];

    if (truckDisplay) truckDisplay.textContent = profile.truck;
    if (crewDisplay) crewDisplay.textContent = profile.crew;

    // Calculate hours & cost
    let hours = profile.baseHours;
    if (distanceKm > 50) hours += Math.round(distanceKm / 80);
    if (hoursDisplay) hoursDisplay.textContent = `${hours} - ${hours + 2} hrs`;

    // Cost formula
    let distanceCost = (distanceKm <= 30) ? 0 : (distanceKm * 1.35);
    let lowEst = Math.round((profile.baseCost + distanceCost) * 0.95);
    let highEst = Math.round((profile.baseCost + distanceCost) * 1.15);
    if (costDisplay) costDisplay.textContent = `$${lowEst.toLocaleString()} - $${highEst.toLocaleString()} CAD`;
  };

  if (sizeBtns.length > 0) {
    sizeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        sizeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        updateCalculator();
      });
    });
  }

  if (distanceSlider) {
    distanceSlider.addEventListener('input', updateCalculator);
    updateCalculator();
  }


  // =========================================================================
  // 7. THE 4-STEP MOVE JOURNEY INTERACTIVE STEPPER
  // =========================================================================
  const stepItems = document.querySelectorAll('.journey-step-item');
  const journeyProgressLine = document.getElementById('journeyProgressFill');

  stepItems.forEach((item, index) => {
    item.addEventListener('click', () => {
      stepItems.forEach(si => si.classList.remove('active'));
      item.classList.add('active');
      if (journeyProgressLine) {
        const pct = (index / (stepItems.length - 1)) * 100;
        journeyProgressLine.style.width = `${pct}%`;
      }
    });
  });


  // =========================================================================
  // 8. INTERACTIVE ROUTE SWITCHER (Highway Route Tabs)
  // =========================================================================
  const routeTabs = document.querySelectorAll('.route-tab-pill');
  const rTitle = document.getElementById('routeTitle');
  const rHwy = document.getElementById('routeHwy');
  const rDist = document.getElementById('routeDist');
  const rTime = document.getElementById('routeTime');
  const rDot = document.getElementById('svgDestDot');
  const rNode = document.getElementById('svgDestNode');
  const rLabel = document.getElementById('svgDestLabel');
  const rPath = document.getElementById('svgHighwayPath');

  const routeData = {
    regina: {
      title: 'Regina & Southern Saskatchewan',
      hwy: 'Saskatchewan Hwy 1 & Ring Road',
      dist: 'Same-Day Local Radius',
      time: 'Same-Day Direct Delivery',
      label: 'Saskatchewan Wide',
      cx: 480, cy: 80,
      path: 'M 60 170 C 160 170, 240 70, 480 80'
    },
    alberta: {
      title: 'Alberta Express (Calgary & Edmonton)',
      hwy: 'Trans-Canada Hwy 1 West',
      dist: '750 km &bull; Dedicated Direct Transit',
      time: 'Next-Day Delivery Available',
      label: 'Calgary / Edmonton',
      cx: 460, cy: 50,
      path: 'M 60 170 C 150 160, 250 40, 460 50'
    },
    pacific: {
      title: 'Pacific Corridor (Vancouver & BC)',
      hwy: 'Hwy 1 via Coquihalla Mountain Pass',
      dist: '1,720 km &bull; Insured Long-Haul',
      time: '3 - 5 Business Days Guaranteed',
      label: 'Vancouver, BC',
      cx: 500, cy: 110,
      path: 'M 60 170 C 180 180, 320 100, 500 110'
    },
    east: {
      title: 'Eastern Express (Winnipeg & Toronto)',
      hwy: 'Trans-Canada Hwy East / Hwy 17',
      dist: '570 km - 2,550 km Direct Logistics',
      time: '2 - 6 Business Days Guaranteed',
      label: 'Winnipeg / Toronto',
      cx: 470, cy: 140,
      path: 'M 60 170 C 180 150, 300 150, 470 140'
    }
  };

  routeTabs.forEach(tab => {
    tab.addEventListener('click', function() {
      routeTabs.forEach(t => t.classList.remove('active'));
      this.classList.add('active');

      const key = this.getAttribute('data-route');
      const data = routeData[key];
      if (!data) return;

      if (rTitle) rTitle.textContent = data.title;
      if (rHwy) rHwy.innerHTML = data.hwy;
      if (rDist) rDist.innerHTML = data.dist;
      if (rTime) rTime.innerHTML = data.time;
      if (rLabel) rLabel.textContent = data.label;

      if (rNode && rDot && rPath) {
        rNode.setAttribute('cx', data.cx);
        rNode.setAttribute('cy', data.cy);
        rDot.setAttribute('cx', data.cx);
        rDot.setAttribute('cy', data.cy);
        rLabel.setAttribute('x', data.cx);
        rLabel.setAttribute('y', data.cy + 35);
        rPath.setAttribute('d', data.path);
      }
    });
  });


  // =========================================================================
  // 9. FAQ ACCORDION TOGGLE
  // =========================================================================
  const faqRows = document.querySelectorAll('.faq-item-row');
  faqRows.forEach(row => {
    const trigger = row.querySelector('.faq-trigger-btn');
    const drawer = row.querySelector('.faq-body-drawer');
    if (!trigger || !drawer) return;

    trigger.addEventListener('click', () => {
      const isCurrentlyActive = row.classList.contains('active');
      
      faqRows.forEach(otherRow => {
        otherRow.classList.remove('active');
        const otherTrigger = otherRow.querySelector('.faq-trigger-btn');
        const otherDrawer = otherRow.querySelector('.faq-body-drawer');
        if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
        if (otherDrawer) otherDrawer.style.maxHeight = null;
      });

      if (!isCurrentlyActive) {
        row.classList.add('active');
        trigger.setAttribute('aria-expanded', 'true');
        drawer.style.maxHeight = drawer.scrollHeight + 'px';
      }
    });
  });


  // =========================================================================
  // 10. STICKY HEADER & MOBILE DRAWER (RAF Throttled to prevent forced reflow)
  // =========================================================================
  const header = document.querySelector('.site-header');
  if (header) {
    let headerTicking = false;
    const updateHeader = () => {
      const isScrolled = window.scrollY > 20;
      if (isScrolled !== header.classList.contains('scrolled')) {
        header.classList.toggle('scrolled', isScrolled);
      }
      headerTicking = false;
    };
    window.addEventListener('scroll', () => {
      if (!headerTicking) {
        window.requestAnimationFrame(updateHeader);
        headerTicking = true;
      }
    }, { passive: true });
  }

  const toggleBtn = document.querySelector('.mobile-nav-toggle');
  const drawer = document.querySelector('.mobile-drawer');
  const overlay = document.querySelector('.mobile-overlay');

  const closeMobileMenu = () => {
    if (toggleBtn) toggleBtn.classList.remove('open');
    if (drawer) drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
  };

  const openMobileMenu = () => {
    if (toggleBtn) toggleBtn.classList.add('open');
    if (drawer) drawer.classList.add('open');
    if (overlay) overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (drawer && drawer.classList.contains('open')) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });
  }

  if (overlay) {
    overlay.addEventListener('click', closeMobileMenu);
  }

  const drawerCloseBtn = document.querySelector('.mobile-drawer-close');
  if (drawerCloseBtn) {
    drawerCloseBtn.addEventListener('click', closeMobileMenu);
  }

  const mobileAccordionToggles = document.querySelectorAll('.mobile-has-submenu > .mobile-link-row');
  mobileAccordionToggles.forEach(row => {
    row.addEventListener('click', (e) => {
      const parent = row.closest('.mobile-has-submenu');
      const submenu = parent ? parent.querySelector('.mobile-submenu') : null;
      if (submenu) {
        e.preventDefault();
        const isOpen = submenu.classList.contains('open');
        document.querySelectorAll('.mobile-submenu').forEach(sm => sm.classList.remove('open'));
        if (!isOpen) {
          submenu.classList.add('open');
        }
      }
    });
  });

  // =========================================================================
  // 11. REVIEWS & TESTIMONIALS INTERACTIVE CAROUSEL CONTROLLER
  // =========================================================================
  const initReviewsCarousel = () => {
    const carousel = document.getElementById('reviewsCarousel');
    if (!carousel) return;

    const track = document.getElementById('reviewsTrack');
    const prevBtn = document.getElementById('reviewsPrevBtn');
    const nextBtn = document.getElementById('reviewsNextBtn');
    const dotsContainer = document.getElementById('reviewsDots');
    if (!track) return;

    const slides = Array.from(track.querySelectorAll('.reviews-carousel-slide'));
    if (!slides.length) return;

    let currentIndex = 0;
    let autoPlayTimer = null;
    let isDragging = false;
    let startX = 0;
    let currentTranslate = 0;

    const getItemsPerView = () => {
      const w = window.innerWidth;
      if (w <= 640) return 1;
      if (w <= 991) return 2;
      return 3;
    };

    const getMaxIndex = () => {
      const perView = getItemsPerView();
      return Math.max(0, slides.length - perView);
    };

    const updateDots = () => {
      if (!dotsContainer) return;
      dotsContainer.innerHTML = '';
      const totalSteps = getMaxIndex() + 1;
      
      if (totalSteps <= 1) {
        dotsContainer.style.display = 'none';
        return;
      }
      dotsContainer.style.display = 'flex';

      for (let i = 0; i < totalSteps; i++) {
        const dot = document.createElement('button');
        dot.className = `carousel-dot ${i === currentIndex ? 'active' : ''}`;
        dot.setAttribute('aria-label', `Go to review slide ${i + 1}`);
        dot.addEventListener('click', (e) => {
          e.preventDefault();
          goToSlide(i);
          resetAutoPlay();
        });
        dotsContainer.appendChild(dot);
      }
    };

    let cachedStep = 0;
    const measureStep = () => {
      const slideElem = slides[0];
      if (slideElem) {
        const slideRect = slideElem.getBoundingClientRect();
        const computedStyle = window.getComputedStyle(track);
        const gap = parseFloat(computedStyle.gap) || 20;
        cachedStep = slideRect.width + gap;
      }
    };

    const goToSlide = (index) => {
      const maxIdx = getMaxIndex();
      if (maxIdx <= 0) {
        track.style.transform = 'translate3d(0, 0, 0)';
        return;
      }

      currentIndex = Math.max(0, Math.min(index, maxIdx));

      if (cachedStep <= 0) measureStep();
      if (cachedStep > 0) {
        track.style.transform = `translate3d(-${currentIndex * cachedStep}px, 0, 0)`;
      }

      // Update dot states
      if (dotsContainer) {
        const dots = dotsContainer.querySelectorAll('.carousel-dot');
        dots.forEach((d, idx) => {
          if (idx === currentIndex) d.classList.add('active');
          else d.classList.remove('active');
        });
      }
    };

    if (prevBtn) {
      prevBtn.removeAttribute('disabled');
      prevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const maxIdx = getMaxIndex();
        if (currentIndex > 0) {
          goToSlide(currentIndex - 1);
        } else {
          goToSlide(maxIdx); // Wrap around to end
        }
        resetAutoPlay();
      });
    }

    if (nextBtn) {
      nextBtn.removeAttribute('disabled');
      nextBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const maxIdx = getMaxIndex();
        if (currentIndex < maxIdx) {
          goToSlide(currentIndex + 1);
        } else {
          goToSlide(0); // Wrap around to start
        }
        resetAutoPlay();
      });
    }

    // Touch Swipe Support
    track.addEventListener('touchstart', (e) => {
      if (!e.touches || !e.touches[0]) return;
      startX = e.touches[0].clientX;
      isDragging = true;
      pauseAutoPlay();
    }, { passive: true });

    track.addEventListener('touchmove', (e) => {
      if (!isDragging || !e.touches || !e.touches[0]) return;
      const currentX = e.touches[0].clientX;
      currentTranslate = currentX - startX;
    }, { passive: true });

    track.addEventListener('touchend', () => {
      if (!isDragging) return;
      isDragging = false;
      const maxIdx = getMaxIndex();
      if (currentTranslate < -45) {
        if (currentIndex < maxIdx) goToSlide(currentIndex + 1);
        else goToSlide(0);
      } else if (currentTranslate > 45) {
        if (currentIndex > 0) goToSlide(currentIndex - 1);
        else goToSlide(maxIdx);
      }
      currentTranslate = 0;
      resetAutoPlay();
    });

    // Auto Play (every 5s)
    const startAutoPlay = () => {
      if (autoPlayTimer) clearInterval(autoPlayTimer);
      autoPlayTimer = setInterval(() => {
        const maxIdx = getMaxIndex();
        if (maxIdx <= 0) return;
        if (currentIndex >= maxIdx) {
          goToSlide(0);
        } else {
          goToSlide(currentIndex + 1);
        }
      }, 5000);
    };

    const pauseAutoPlay = () => {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    };

    const resetAutoPlay = () => {
      pauseAutoPlay();
      startAutoPlay();
    };

    carousel.addEventListener('mouseenter', pauseAutoPlay);
    carousel.addEventListener('mouseleave', startAutoPlay);

    window.addEventListener('resize', () => {
      measureStep();
      updateDots();
      goToSlide(currentIndex);
    }, { passive: true });

    measureStep();
    updateDots();
    goToSlide(0);
    startAutoPlay();
  };

  // Defer heavy carousel DOM measurement until browser is completely idle
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => initReviewsCarousel());
  } else {
    setTimeout(initReviewsCarousel, 120);
  }

});

// Global Function for Read More / Read Less on Reviews
window.toggleReviewExpand = function(btn) {
  if (!btn) return;
  const quoteBox = btn.closest('.review-quote-box') || btn.closest('.review-card-item');
  if (!quoteBox) return;

  const contentBody = quoteBox.querySelector('.review-content-body');
  if (!contentBody) return;

  const fullText = contentBody.getAttribute('data-full');
  const shortText = contentBody.getAttribute('data-short');

  const isExpanded = btn.classList.contains('expanded');

  if (isExpanded) {
    contentBody.textContent = shortText;
    btn.textContent = 'Read More';
    btn.classList.remove('expanded');
  } else {
    contentBody.textContent = fullText;
    btn.textContent = 'Read Less';
    btn.classList.add('expanded');
  }
};
