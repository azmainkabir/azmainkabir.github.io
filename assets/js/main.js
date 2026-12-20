(function() {
  "use strict";

  /**
   * Easy selector helper function
   */
  const select = (el, all = false) => {
    el = el.trim()
    if (all) {
      return [...document.querySelectorAll(el)]
    } else {
      return document.querySelector(el)
    }
  }

  /**
   * Easy event listener function
   */
  const on = (type, el, listener, all = false) => {
    let selectEl = select(el, all)
    if (selectEl) {
      if (all) {
        selectEl.forEach(e => e.addEventListener(type, listener))
      } else {
        selectEl.addEventListener(type, listener)
      }
    }
  }

  /**
   * Easy on scroll event listener
   */
  const onscroll = (el, listener) => {
    el.addEventListener('scroll', listener)
  }

  /**
   * Navbar links active state on scroll
   */
  let navbarlinks = select('#navbar .scrollto', true)
  const navbarlinksActive = () => {
    let position = window.scrollY + 200
    navbarlinks.forEach(navbarlink => {
      if (!navbarlink.hash) return
      let section = select(navbarlink.hash)
      if (!section) return
      if (position >= section.offsetTop && position <= (section.offsetTop + section.offsetHeight)) {
        navbarlink.classList.add('active')
      } else {
        navbarlink.classList.remove('active')
      }
    })
  }
  window.addEventListener('load', navbarlinksActive)
  onscroll(document, navbarlinksActive)

  /**
   * Scrolls to an element with header offset
   */
  const scrollto = (el) => {
    const target = select(el)
    if (!target) return
    // Its place in the page, also for a block inside a section (offsetTop alone is only relative to its
    // positioned parent); offsets, unlike getBoundingClientRect, ignore a fade-in transform still in play.
    // A section lands at the very top; a block inside one (the career journey) keeps a little room above it.
    let elementPos = 0
    for (let node = target; node; node = node.offsetParent) elementPos += node.offsetTop
    if (target.tagName !== 'SECTION') elementPos = Math.max(elementPos - 24, 0)
    window.scrollTo({
      top: elementPos,
      behavior: 'smooth'
    })
  }

  /**
   * Back to top button
   */
  let backtotop = select('.back-to-top')
  if (backtotop) {
    const toggleBacktotop = () => {
      if (window.scrollY > 100) {
        backtotop.classList.add('active')
      } else {
        backtotop.classList.remove('active')
      }
    }
    window.addEventListener('load', toggleBacktotop)
    onscroll(document, toggleBacktotop)
  }

  /**
   * Mobile nav toggle
   */
  const mobileNavToggle = select('.mobile-nav-toggle');
  const header = select('#header');
  const closeMobileNav = () => {
    let body = select('body');
    if (!body || !body.classList.contains('mobile-nav-active')) return;

    body.classList.remove('mobile-nav-active');

    if (mobileNavToggle) {
      mobileNavToggle.setAttribute('aria-expanded', 'false');
      mobileNavToggle.setAttribute('aria-label', 'Open navigation');
    }
  }

  on('click', '.mobile-nav-toggle', function(e) {
    e.stopPropagation();
    const body = select('body');
    const isOpen = body.classList.toggle('mobile-nav-active');

    this.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    this.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  })

  document.addEventListener('click', (event) => {
    const body = select('body');
    if (!body || !body.classList.contains('mobile-nav-active')) return;
    if (header && header.contains(event.target)) return;
    if (mobileNavToggle && mobileNavToggle.contains(event.target)) return;

    closeMobileNav();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMobileNav();
    }
  });

  /**
   * Scrool with ofset on links with a class name .scrollto
   */
  on('click', '.scrollto', function(e) {
    if (select(this.hash)) {
      e.preventDefault()

      let body = select('body')
      if (body.classList.contains('mobile-nav-active')) {
        closeMobileNav()
      }
      scrollto(this.hash)
    }
  }, true)

  /**
   * Scroll with ofset on page load with hash links in the url
   */
  // the Recognition section used to be called #testimonials: old links still land on it
  if (window.location.hash === '#testimonials' && history.replaceState) {
    history.replaceState(null, '', '#recognition');
  }

  window.addEventListener('load', () => {
    if (window.location.hash) {
      if (select(window.location.hash)) {
        // after the other load work: the portfolio grid settles to its first few projects on load, which
        // changes the height of everything above the later sections
        setTimeout(() => scrollto(window.location.hash), 120)
      }
    }
  });

  /**
   * Preloader
   */
  let preloader = select('#preloader');
  if (preloader) {
    window.addEventListener('load', () => {
      preloader.remove()
    });
  }

  // Decorative animations (aurora, glowing dots) stay paused until loading is done, so the spinner stays smooth.
  // theme-ready (one frame later) lets the sun glide between themes; the saved theme never animates in.
  const markPageLoaded = () => {
    document.body.classList.add('is-loaded');
    requestAnimationFrame(() => document.body.classList.add('theme-ready'));
  };
  if (document.readyState === 'complete') markPageLoaded();
  else window.addEventListener('load', markPageLoaded, { once: true });

  /*
   * Work that can wait (the night sky's setup, shrinking oversized pictures) waits for the welcome: until
   * the page has loaded, the tour of the themes has played and the hero has zoomed in, so none of it
   * lands in the middle of those animations and makes them stutter. Without a tour, right after loading.
   */
  const whenWelcomeDone = (callback) => {
    const afterTour = () => {
      if (!document.body.classList.contains('tour-hold')) {
        // the zoom-in after the tour takes ~1.1s (body.tour-reveal)
        if (document.body.classList.contains('tour-reveal')) setTimeout(callback, 1200);
        else callback();
        return;
      }
      document.addEventListener('themetour:end', () => setTimeout(callback, 1200), { once: true });
    };
    if (document.readyState === 'complete') afterTour();
    else window.addEventListener('load', afterTour, { once: true });
  };

  // Theme switch (light / dusk / dark): sweep the old sky away through a sunset or dawn glow over the hero.
  // Only for a choice made on the switch (not the saved theme applied on load), only while the hero is visible.
  let passHeroClouds = null; // set by the time-lapse clouds below
  const themeHero = select('#hero');
  const themeSwitch = select('#theme-switch');
  if (themeHero && themeSwitch && 'MutationObserver' in window) {
    const themeMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const currentTheme = () => {
      const classes = document.body.classList;
      if (classes.contains('dusk-mode')) return 'dusk';
      return classes.contains('dark-mode') ? 'dark' : 'light';
    };
    let themeArmed = false;
    let themeWas = currentTheme();
    let themeTimer = null;
    // Capture phase on the switch: runs before the option's own click handler changes the theme
    themeSwitch.addEventListener('click', () => { themeArmed = true; }, true);
    themeSwitch.addEventListener('keydown', () => { themeArmed = true; }, true);
    // Runs as a microtask right after the classes change, before the next paint, so there is no flash
    new MutationObserver(() => {
      const theme = currentTheme();
      if (theme === themeWas) return;
      const from = themeWas;
      themeWas = theme;
      // A choice on the switch, or a step of the welcome tour (the switch has .is-touring)
      if (!themeArmed && !themeSwitch.classList.contains('is-touring')) return;
      themeArmed = false;
      if (themeMotion.matches || themeHero.classList.contains('is-offscreen')) return;
      if (passHeroClouds) passHeroClouds();
      themeHero.classList.remove('theme-shift');
      void themeHero.offsetWidth; // restart the sweep if the theme changes again mid-way
      themeHero.dataset.themeFrom = from;
      themeHero.dataset.themeTo = theme;
      themeHero.classList.add('theme-shift');
      clearTimeout(themeTimer);
      // the sun's glide (1.3s, or 0.36s in the welcome tour's quick mode) stays behind the ridge till it ends
      themeTimer = setTimeout(() => themeHero.classList.remove('theme-shift'), document.body.classList.contains('theme-quick') ? 460 : 1500);
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  /*
   * Time-lapse clouds (see .hero-clouds in style.css). While the weather changes they stream across the
   * sky, right to left, each on a loop of its own (fast: a pass takes about half a second). When it settles,
   * no new cloud comes in: each finishes the pass it is on, speeding up, and leaves over the left edge, so the
   * sky is clear and still as soon as it lands, with nothing fading away in place.
   * Welcome tour: from the moment the page shows until the tour lands on the saved theme.
   * A theme switch: for the first part of the sky's change.
   */
  const heroClouds = select('#hero .hero-clouds');
  const cloudMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (heroClouds && heroClouds.animate) {
    const cloudEls = [...heroClouds.querySelectorAll('.hero-cloud')];
    const CLOUD_PASS = [0.62, 0.46, 0.78, 0.42, 0.55, 0.5];      // seconds to cross the sky
    const CLOUD_START = [0.2, 0.55, 0.38, 0.8, 0.08, 0.66];      // how far along each is when they appear
    let cloudAnims = [];
    let cloudLeaving = false;
    let cloudStopTimer = null;

    const cloudsGone = () => {
      heroClouds.classList.remove('is-passing');
      cloudAnims.forEach((anim) => anim.cancel());
      cloudAnims = [];
      cloudLeaving = false;
    };

    const startClouds = () => {
      if (cloudMotion.matches) return;
      clearTimeout(cloudStopTimer);
      // already in the sky (perhaps on their way out): keep them streaming
      if (cloudAnims.length) {
        cloudLeaving = false;
        cloudAnims.forEach((anim) => {
          anim.effect.updateTiming({ iterations: Infinity });
          anim.updatePlaybackRate(1);
        });
        return;
      }
      heroClouds.classList.add('is-passing');
      const skyWidth = heroClouds.clientWidth;
      cloudAnims = cloudEls.map((cloud, index) => {
        const distance = skyWidth + cloud.offsetWidth; // from just off the right edge to just off the left
        const anim = cloud.animate([
          { transform: 'translate3d(0, 0, 0) scaleX(1)' },
          { transform: `translate3d(${-distance}px, 0, 0) scaleX(1.12)` }
        ], { duration: CLOUD_PASS[index % CLOUD_PASS.length] * 1000, iterations: Infinity, easing: 'linear' });
        anim.currentTime = CLOUD_START[index % CLOUD_START.length] * CLOUD_PASS[index % CLOUD_PASS.length] * 1000;
        return anim;
      });
    };

    const stopClouds = () => {
      if (!cloudAnims.length || cloudLeaving) return;
      cloudLeaving = true;
      const anims = cloudAnims;
      anims.forEach((anim) => {
        // this pass is its last one, at double speed
        const pass = anim.effect.getComputedTiming().currentIteration || 0;
        anim.effect.updateTiming({ iterations: pass + 1 });
        anim.updatePlaybackRate(2);
      });
      Promise.all(anims.map((anim) => anim.finished)).then(() => {
        if (cloudLeaving && cloudAnims === anims) cloudsGone();
      }, () => {});
    };

    // the welcome tour: from the moment the page shows until it lands
    const startTourClouds = () => {
      if (!document.body.classList.contains('tour-hold')) return;
      startClouds();
      document.addEventListener('themetour:landing', stopClouds, { once: true });
    };
    if (document.readyState === 'complete') startTourClouds();
    else window.addEventListener('load', startTourClouds, { once: true });

    // a theme picked on the switch (the sweep below calls this): clouds for the first part of the change
    passHeroClouds = () => {
      if (document.body.classList.contains('tour-hold')) return; // the tour runs its own
      startClouds();
      cloudStopTimer = setTimeout(stopClouds, 650);
    };
  }

  // Pause the hero's CSS animations (aurora, rays, moving dots) while the hero is scrolled out of view
  const heroForPause = select('#hero');
  if (heroForPause && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      heroForPause.classList.toggle('is-offscreen', !entries[0].isIntersecting);
    }).observe(heroForPause);
  }

  // Same for each section's drifting signal dot: only the sections on screen animate
  const pausableSections = select('main > section', true);
  if (pausableSections.length && 'IntersectionObserver' in window) {
    const sectionPause = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('is-offscreen', !entry.isIntersecting));
    });
    pausableSections.forEach((section) => sectionPause.observe(section));
  }

  /**
   * Hero interactive console
   */
  const heroTerminal = select('#hero-terminal');
  if (heroTerminal) {
    const heroTerminalInput = select('#hero-terminal-input');
    const heroTerminalOutput = select('#hero-terminal-output');
    const heroTerminalPrompt = select('.hero-console-prompt');
    const heroTerminalScreen = select('.hero-console-screen');
    const terminalCommands = ['cat', 'cd', 'clear', 'date', 'echo', 'find', 'grep', 'help', 'history', 'ls', 'man', 'open', 'pwd', 'sudo', 'tree', 'uname', 'whoami'];
    const terminalHistory = [];
    let terminalHistoryIndex = 0;
    let currentTerminalPath = '~';

    const tokenizeTerminalCommand = (value) => value.match(/"[^"]*"|'[^']*'|\S+/g)?.map((part) => part.replace(/^["']|["']$/g, '')) || [];

    const cleanTerminalText = (value) => value.replace(/\s+/g, ' ').trim();

    const slugTerminalName = (value) => cleanTerminalText(value)
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const getTerminalText = (selector, fallback = '', root = document) => {
      const element = root.querySelector(selector);
      return element ? cleanTerminalText(element.textContent) : fallback;
    }

    const getTerminalTexts = (selector, root = document) => [...root.querySelectorAll(selector)]
      .map((element) => cleanTerminalText(element.textContent))
      .filter(Boolean);

    const getSkillLabel = (skillElement) => {
      const valueElement = skillElement.querySelector('.val');
      const value = valueElement ? cleanTerminalText(valueElement.textContent) : '';
      const name = cleanTerminalText(skillElement.textContent.replace(value, ''));
      return value ? `${name}: ${value}` : name;
    }

    const getResumeGroups = () => {
      const groups = {};

      const addResumeItem = (groupName, element) => {
        const name = getTerminalText('.name', '', element) || getTerminalText('.name-place', '', element);
        const place = getTerminalText('.place', '', element);
        const dates = getTerminalTexts('.date', element);
        const titles = getTerminalTexts('.title', element);
        const bullets = getTerminalTexts('li', element).slice(0, 2);
        const heading = [
          name,
          place ? `(${place})` : '',
          titles.length ? `- ${titles.join(' / ')}` : '',
          dates.length ? `[${dates.join(' / ')}]` : ''
        ].filter(Boolean).join(' ');

        groups[groupName] = groups[groupName] || [];
        groups[groupName].push([heading, ...bullets.map((bullet) => `  - ${bullet}`)].filter(Boolean).join('\n'));
      }

      const sectionGroups = select('.resume-section-group', true);

      if (sectionGroups.length) {
        sectionGroups.forEach((group) => {
          const title = getTerminalText('.resume-title', '', group);
          if (!title) return;

          select('.resume-item', true).filter((item) => group.contains(item)).forEach((item) => {
            addResumeItem(title, item);
          });
        });

        return groups;
      }

      let currentGroup = '';

      select('.resume-list > *', true).forEach((element) => {
        if (element.classList.contains('resume-title')) {
          currentGroup = cleanTerminalText(element.textContent);
          groups[currentGroup] = groups[currentGroup] || [];
          return;
        }

        if (currentGroup && element.classList.contains('resume-item')) {
          addResumeItem(currentGroup, element);
        }
      });

      return groups;
    }

    // Only real web/mail links are shown or opened
    const isTerminalUrl = (href) => /^(https?:|mailto:)/i.test(href || '');

    /*
     * Every profile link on the page, read live from the existing markup (hero and footer social icons,
     * links in the contact section), so adding, changing or removing a link there updates the terminal too.
     * Returns [{ name, label, href }] with one entry per address.
     */
    const getTerminalProfiles = () => {
      const profiles = [];
      const seen = new Set();
      const add = (label, href) => {
        const name = slugTerminalName(label);
        const key = (href || '').replace(/\/+$/, '').toLowerCase();
        if (!name || !isTerminalUrl(href) || seen.has(key)) return;
        seen.add(key);
        profiles.push({ name, label: cleanTerminalText(label), href });
      };

      select('.social-links a[href]', true).forEach((link) => {
        add(link.getAttribute('aria-label') || link.getAttribute('title') || link.className, link.href);
      });
      select('#contact .contact-details a[href]', true).forEach((link) => {
        add(link.dataset.label || link.textContent, link.href);
      });

      return profiles;
    }

    const getContactLines = () => {
      const profiles = getTerminalProfiles();
      const shown = new Set();
      // The location comes from the About section, the one place it is written
      const location = [getTerminalText('[data-profile="city"]'), getTerminalText('[data-profile="country"]')].filter(Boolean).join(', ');
      const contactItems = [
        location ? `Location: ${location}` : '',
        ...select('#contact .contact-details a[href]', true).filter((link) => isTerminalUrl(link.href)).map((link) => {
          shown.add(link.href);
          return `${link.dataset.label || cleanTerminalText(link.textContent)}: ${link.href}`;
        })
      ].filter(Boolean);
      const profileLines = profiles.filter((profile) => !shown.has(profile.href)).map((profile) => `${profile.label}: ${profile.href}`);

      return [
        ...contactItems,
        ...(profileLines.length ? ['Profiles:', ...profileLines] : []),
        'Use cd contact to jump to the contact form.'
      ].filter(Boolean);
    }

    const getPortfolioLines = () => {
      const projects = select('#portfolio .portfolio-item', true).map((item) => {
        const title = getTerminalText('h4', '', item);
        const category = getTerminalText('.portfolio-category', '', item);
        const year = getTerminalText('.portfolio-year', '', item);
        const stack = getTerminalTexts('.portfolio-stack li', item).join(', ');
        const meta = [year, stack].filter(Boolean).join(' · ');
        const summary = getTerminalText('.portfolio-summary', '', item);
        return [title, category ? `(${category})` : '', meta ? `[${meta}]` : '', summary ? `- ${summary}` : ''].filter(Boolean).join(' ');
      }).filter(Boolean);

      return projects.length ? [...projects, 'Use open <project> to view one, or cd projects to see them all.'] : ['No portfolio items found.'];
    }

    const getPortfolioProjects = () => select('#portfolio .portfolio-item[data-project]', true).reduce((projects, item) => {
      projects[item.dataset.project] = item;
      return projects;
    }, {});

    const openPortfolioProject = (item) => {
      const externalLink = item.querySelector('.portfolio-links a[target="_blank"]');
      if (externalLink) {
        window.open(externalLink.href, '_blank', 'noopener,noreferrer');
        return externalLink.href.includes('github.com') ? 'source on GitHub' : 'paper';
      }

      const lightboxLink = item.querySelector('.portfolio-details-lightbox') || item.querySelector('.portfolio-lightbox');
      if (lightboxLink) {
        lightboxLink.click();
        return lightboxLink.classList.contains('portfolio-details-lightbox') ? 'project details' : 'preview';
      }

      return null;
    }

    const showAllPortfolioItems = () => {
      const allFilter = select('#portfolio-flters li[data-filter="*"]');
      if (allFilter && !allFilter.classList.contains('filter-active')) allFilter.click();

      const container = select('#portfolio .portfolio-container');
      if (container) container.dispatchEvent(new CustomEvent('portfolio:show-all'));
    }

    const getRecognitionLines = () => {
      const awards = select('#recognition .award-card', true).map((item) => {
        const title = getTerminalText('.award-title', '', item);
        const kicker = getTerminalText('.award-kicker', '', item);
        const from = getTerminalText('.award-from', '', item);
        const quote = getTerminalText('.award-quote', '', item);
        const isNote = Boolean(item.querySelector('.award-note'));
        const line = quote ? (isNote ? `- ${quote}` : `- "${quote}"`) : '';
        return [kicker ? `${kicker}:` : '', title, from ? `(${from})` : '', line].filter(Boolean).join(' ');
      });
      const reviews = select('#recognition .review-card', true).map((item) => {
        const name = getTerminalText('.review-who h3', '', item);
        const role = getTerminalText('.review-who span', '', item);
        const quote = getTerminalTexts('.review-quote p', item).join(' / ');
        return [name, role ? `(${role})` : '', quote ? `- ${quote}` : ''].filter(Boolean).join(' ');
      });
      const items = [...awards, ...reviews].filter(Boolean);

      return items.length ? items : ['No recognition found.'];
    }

    // The career journey (in the about section, not a section of its own): its milestones, in order
    const getJourneyLines = () => {
      const stops = select('#career-journey .career-stop', true).map((stop, index) => {
        const role = getTerminalText('.career-role', '', stop);
        const org = getTerminalText('.career-org', '', stop);
        const when = cleanTerminalText(stop.dataset.date || getTerminalText('.career-date', '', stop));
        const where = cleanTerminalText(stop.dataset.place || '');
        return `${index + 1}. ${[role, org].filter(Boolean).join(', ')}${when ? ` \u00b7 ${when}` : ''}${where ? ` \u00b7 ${where}` : ''}`;
      });
      return stops.length ? [...stops, 'Use cd journey to walk through it on the page.'] : ['No milestones found.'];
    }

    const getGenericSectionLines = (section) => {
      const title = getTerminalText('.section-title h2', section.id, section);
      const intro = getTerminalText('.section-title p', '', section);
      return [title, intro].filter(Boolean);
    }

    const getSectionReader = (section) => {
      const sectionReaders = {
        about: () => [
          getTerminalText('#hero h1', 'Azmain Kabir'),
          getTerminalText('#hero .hero-summary'),
          getTerminalText('#about .section-title p'),
          getTerminalText('#about .content h3')
        ].filter(Boolean),
        skills: () => [
          `Focus: ${getTerminalTexts('#hero .tech-chip').join(', ')}`,
          ...select('#skills .skill', true).map(getSkillLabel)
        ].filter((line) => line !== 'Focus: '),
        resume: () => {
          const groups = getResumeGroups();
          const lines = Object.entries(groups).map(([title, items]) => `${title}: ${items.length} ${items.length === 1 ? 'entry' : 'entries'}`);
          return [...lines, 'Use cd resume to jump to the full resume section.'];
        },
        portfolio: getPortfolioLines,
        recognition: getRecognitionLines,
        contact: getContactLines
      };

      return sectionReaders[section.id] || (() => getGenericSectionLines(section));
    }

    // Words people naturally type for a section, mapped to the names the page provides (first one present wins).
    // None of these may be a shell command name: names are checked before commands.
    const TERMINAL_SYNONYMS = {
      experience: ['work-experience', 'work'],
      experiences: ['work-experience', 'work'],
      jobs: ['work-experience', 'work'],
      job: ['work-experience', 'work'],
      career: ['journey', 'work-experience', 'work'],
      'career-journey': ['journey'],
      timeline: ['journey'],
      milestones: ['journey'],
      milestone: ['journey'],
      employment: ['work-experience', 'work'],
      papers: ['research-papers', 'research'],
      paper: ['research-papers', 'research'],
      publications: ['research-papers', 'research'],
      publication: ['research-papers', 'research'],
      talks: ['research-talks', 'research'],
      talk: ['research-talks', 'research'],
      presentations: ['research-talks', 'research'],
      awards: ['accomplishments'],
      award: ['accomplishments'],
      achievements: ['accomplishments'],
      honors: ['accomplishments'],
      honours: ['accomplishments'],
      degree: ['education'],
      degrees: ['education'],
      school: ['education'],
      university: ['education'],
      studies: ['education'],
      cv: ['resume'],
      bio: ['about'],
      me: ['about'],
      reviews: ['recognition'],
      testimonials: ['recognition'],
      recommendations: ['recognition'],
      email: ['contact'],
      hire: ['contact'],
      links: ['contact'],
      socials: ['contact'],
      social: ['contact'],
      profiles: ['contact']
    };
    const TERMINAL_STOP_WORDS = ['and', 'or', 'of', 'the', 'in', 'for', 'a', 'an', 'to'];

    const getTerminalFiles = () => {
      const files = {};

      // canonical: the name an alias stands for, so "experience" and "work" count as the same section
      const addFile = (name, reader, route, hidden = false, canonical = '') => {
        const fileName = slugTerminalName(name);
        if (!fileName || files[fileName] || terminalCommands.includes(fileName)) return;
        files[fileName] = { reader, route, hidden, canonical: canonical || fileName };
      }

      select('main > section[id]', true).forEach((section) => {
        addFile(section.id, getSectionReader(section), `#${section.id}`);
        // the career journey lives inside a section (about), yet can be read and jumped to by its own name
        if (section.querySelector('#career-journey')) addFile('journey', getJourneyLines, '#career-journey');
        if (section.id === 'portfolio') {
          addFile('projects', getPortfolioLines, '#portfolio');
        }
      });

      const resumeGroups = getResumeGroups();
      const groupedResumeAliases = {};

      Object.entries(resumeGroups).forEach(([title, items]) => {
        const slug = slugTerminalName(title);
        const words = slug.split('-').filter((word) => word && !TERMINAL_STOP_WORDS.includes(word));
        const reader = () => items;

        if (words.length > 1) {
          addFile(slug, reader, '#resume', true);
          // Every word of the heading works ("Work Experience" -> work, experience); the first is listed by ls
          words.forEach((word, index) => {
            groupedResumeAliases[word] = groupedResumeAliases[word] || { listed: false, groups: [] };
            groupedResumeAliases[word].listed = groupedResumeAliases[word].listed || index === 0;
            groupedResumeAliases[word].groups.push({ slug, items });
          });
        } else {
          addFile(slug, reader, '#resume');
        }
      });

      // A word shared by several headings ("research") reads all of them
      Object.entries(groupedResumeAliases).forEach(([alias, { listed, groups }]) => {
        const canonical = groups.length === 1 ? groups[0].slug : alias;
        addFile(alias, () => groups.flatMap((group) => group.items), '#resume', !listed, canonical);
      });

      Object.entries(TERMINAL_SYNONYMS).forEach(([alias, targets]) => {
        const target = targets.find((name) => files[name]);
        if (target) addFile(alias, files[target].reader, files[target].route, true, files[target].canonical);
      });

      return files;
    }

    /*
     * Turn whatever was typed into a section name: case and spaces don't matter ("Work Experience"),
     * singular/plural both work (skill, projects), and with fuzzy on, a unique start of a name does too (edu).
     * Returns the file name, or null.
     */
    const resolveTerminalFile = (value, fuzzy = true) => {
      const files = getTerminalFiles();
      const name = slugTerminalName(String(value || ''));
      if (!name) return null;

      const forms = [name, name.replace(/ies$/, 'y'), name.replace(/s$/, ''), `${name}s`, name.replace(/y$/, 'ies')];
      const exact = forms.find((form) => files[form]);
      if (exact) return exact;
      if (!fuzzy || name.length < 3) return null;

      const hits = Object.keys(files).filter((fileName) => fileName.startsWith(name));
      const sections = new Set(hits.map((fileName) => files[fileName].canonical));
      if (sections.size !== 1) return null;
      // Prefer a listed name, then the shortest
      return hits.sort((a, b) => (files[a].hidden - files[b].hidden) || (a.length - b.length))[0];
    }

    // Close names for a "did you mean" line
    const suggestTerminalFiles = (value) => {
      const name = slugTerminalName(String(value || ''));
      if (!name) return [];
      const head = name.slice(0, 3);
      return getTerminalFileNames(true).filter((fileName) => fileName.startsWith(head) || fileName.includes(name) || name.includes(fileName)).slice(0, 4);
    }

    const getTerminalFileNames = (includeHidden = false) => Object.entries(getTerminalFiles())
      .filter(([, file]) => includeHidden || !file.hidden)
      .map(([fileName]) => fileName);

    const getTerminalRoutes = () => Object.entries(getTerminalFiles()).reduce((routes, [fileName, file]) => {
      routes[fileName] = file.route;
      return routes;
    }, {
      '~': '#hero',
      home: '#hero',
      '..': '#hero'
    });

    // name -> address for `open`, from the same live list as contact (first link for a name wins)
    const getTerminalExternalLinks = () => getTerminalProfiles().reduce((links, profile) => {
      if (!links[profile.name]) links[profile.name] = profile.href;
      return links;
    }, {});

    const getTerminalTryLine = () => {
      const files = getTerminalFileNames();
      const catExample = files.includes('skills') ? 'skills' : files[0] || 'about';
      const grepExample = files.includes('work') ? 'work' : catExample;
      const navExample = files.includes('contact') ? 'cd contact' : 'ls';
      return `try: help, ls, cat ${catExample}, grep python ${grepExample}, or ${navExample}`;
    }

    // Welcome banner only; suggestions live in their own panel below the prompt
    const getDefaultTerminalLines = () => [
      "Welcome to Azmain's portfolio shell.",
      'Type a command below, or pick a quick command.'
    ];

    const readTerminalFile = (fileName) => {
      const resolved = resolveTerminalFile(fileName);
      const file = resolved && getTerminalFiles()[resolved];
      if (!file) return null;
      const lines = file.reader().filter(Boolean);
      return lines.length ? lines : [`${fileName}: no page content found`];
    }

    const formatTerminalPrompt = (promptPath = currentTerminalPath) => `azmain@website:${promptPath}$`;

    // Coloured prompt: user@host (green) : path (blue) $
    const buildTerminalPrompt = (container, promptPath) => {
      container.textContent = '';
      [['term-user', 'azmain@website'], ['term-sep', ':'], ['term-path', promptPath], ['term-sep', '$']].forEach(([className, text]) => {
        const part = document.createElement('span');
        part.className = className;
        part.textContent = text;
        container.appendChild(part);
      });
    }

    const syncTerminalPrompt = () => {
      if (!heroTerminalPrompt) return;
      buildTerminalPrompt(heroTerminalPrompt, currentTerminalPath);
    }

    const moveTerminalCaretToEnd = () => {
      if (!heroTerminalInput) return;
      const endPosition = heroTerminalInput.value.length;
      heroTerminalInput.setSelectionRange(endPosition, endPosition);
    }

    /*
     * Scrollback: each command becomes an entry (prompt + command, then its output), appended like a
     * real terminal and auto-scrolled to the newest. Lines are lightly typed for colour:
     * errors, hints, "Label: value", headings, help rows, and ls listings (clickable).
     */
    const TERMINAL_MAX_ENTRIES = 40;
    let terminalRunCommand = null; // set below: types a command into the prompt, then runs it

    // The screen scrolls as one piece (output + live prompt), so the prompt is always the last line
    const scrollTerminalToEnd = () => {
      const screen = heroTerminalScreen || heroTerminalOutput;
      if (screen) screen.scrollTop = screen.scrollHeight;
    }

    const trimTerminalScrollback = () => {
      while (heroTerminalOutput.children.length > TERMINAL_MAX_ENTRIES) {
        heroTerminalOutput.firstElementChild.remove();
      }
    }

    const clearTerminalScreen = () => {
      if (heroTerminalOutput) heroTerminalOutput.textContent = '';
    }

    // Text with any http(s)/mailto addresses turned into links that open in a new tab
    const appendTerminalText = (parent, text) => {
      String(text).split(/((?:https?:\/\/|mailto:)[^\s<>"']+)/i).forEach((part, index) => {
        if (!part) return;
        if (index % 2 === 0) {
          parent.append(part);
          return;
        }
        const url = part.replace(/[.,;:)]+$/, '');
        const link = document.createElement('a');
        link.className = 'term-link';
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = url.replace(/^mailto:/i, '');
        parent.append(link, part.slice(url.length));
      });
    }

    const makeTerminalLine = (line) => {
      const text = String(line);
      const row = document.createElement('div');
      row.className = 'term-line';

      const isError = /command not found|no such|no matches|permission denied|nothing to open|^usage:/i.test(text);
      const isHint = /^(use |try[: ]|navigating to|opening )/i.test(text);
      const helpRow = text.match(/^ {2}(\S.*?) {2,}(.+)$/);
      const keyValue = text.match(/^([A-Za-z][\w &'().,/+#-]{0,38}):\s+(.+)$/);

      if (isError) {
        row.classList.add('is-error');
        row.textContent = text;
      } else if (isHint) {
        row.classList.add('is-hint');
        row.textContent = text;
      } else if (helpRow) {
        row.classList.add('is-row');
        const commandCell = document.createElement('span');
        commandCell.className = 'term-cmdcol';
        commandCell.textContent = helpRow[1];
        const description = document.createElement('span');
        description.textContent = helpRow[2];
        row.append(commandCell, description);
      } else if (/^[^:]{1,40}:$/.test(text)) {
        row.classList.add('is-heading');
        row.textContent = text;
      } else if (keyValue) {
        const key = document.createElement('span');
        key.className = 'term-key';
        key.textContent = `${keyValue[1]}:`;
        row.append(key, ' ');
        appendTerminalText(row, keyValue[2]);
      } else {
        appendTerminalText(row, text);
      }
      return row;
    }

    // ls-style listing: names in columns; clicking one runs `cat <name>`
    const makeTerminalGrid = (names) => {
      const grid = document.createElement('div');
      grid.className = 'term-grid';
      names.forEach((name) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'term-file';
        item.textContent = name;
        item.title = `cat ${name}`;
        item.addEventListener('click', () => terminalRunCommand && terminalRunCommand(`cat ${name}`));
        grid.appendChild(item);
      });
      return grid;
    }

    const appendTerminalEntry = (promptPath, rawCommand, lines = [], command = '') => {
      if (!heroTerminalOutput) return;
      const entry = document.createElement('div');
      entry.className = 'term-entry';

      const commandRow = document.createElement('div');
      commandRow.className = 'term-command';
      const prompt = document.createElement('span');
      prompt.className = 'term-prompt';
      buildTerminalPrompt(prompt, promptPath);
      const typed = document.createElement('span');
      typed.className = 'term-typed';
      typed.textContent = rawCommand;
      commandRow.append(prompt, ' ', typed);
      entry.appendChild(commandRow);

      if (lines.length) {
        const output = document.createElement('div');
        output.className = 'term-output';
        const names = lines.map((line) => String(line).replace(/^\.\/?/, '')).filter(Boolean);
        const isListing = ['ls', 'tree', 'find'].includes(command) && lines.every((line) => /^[\w./-]+$/.test(line));
        if (isListing && names.length) {
          output.appendChild(makeTerminalGrid(names));
        } else {
          lines.forEach((line) => output.appendChild(makeTerminalLine(line)));
        }
        entry.appendChild(output);
      }

      heroTerminalOutput.appendChild(entry);
      trimTerminalScrollback();
      scrollTerminalToEnd();
    }

    // System text with no prompt (login line, welcome banner). Returns the last line so it can be updated.
    const appendTerminalSystem = (lines, extraClass = '') => {
      if (!heroTerminalOutput) return null;
      let last = null;
      lines.forEach((line, index) => {
        last = document.createElement('div');
        last.className = `term-line is-system${extraClass ? ` ${extraClass}` : ''}${extraClass === 'is-welcome' && index > 0 ? ' is-sub' : ''}`;
        last.textContent = line;
        heroTerminalOutput.appendChild(last);
      });
      trimTerminalScrollback();
      scrollTerminalToEnd();
      return last;
    }

    const scrollTerminalTo = (sectionId) => {
      setTimeout(() => scrollto(sectionId), 250);
    }

    const terminalHelp = () => [
      'Commands:',
      '  ls              list the sections you can read',
      '  cat <section>   read a section, e.g. cat skills',
      '  cd <section>    scroll the page to a section',
      '  open <name>     open a project or profile, e.g. open github',
      '  grep <word>     search everything, e.g. grep python',
      '  history         show what you have typed',
      '  clear           clear the screen',
      `Sections: ${getTerminalFileNames().join(', ')}`,
      `Projects: ${Object.keys(getPortfolioProjects()).join(', ')}`,
      `Profiles: ${Object.keys(getTerminalExternalLinks()).join(', ')}`
    ];

    const runTerminalCommand = (rawCommand) => {
      const parts = tokenizeTerminalCommand(rawCommand);
      const command = (parts[0] || '').toLowerCase();
      const args = parts.slice(1);

      if (!command) return getDefaultTerminalLines();

      // A section name on its own reads it ("experience", "Work Experience"); shell commands keep priority
      if (!terminalCommands.includes(command)) {
        const typedName = resolveTerminalFile(parts.join(' '), false) || resolveTerminalFile(command, false);
        if (typedName) return readTerminalFile(typedName);
      }

      switch (command) {
        case 'help':
        case 'man':
          return terminalHelp();

        case 'clear':
          return getDefaultTerminalLines();

        case 'ls':
          if (currentTerminalPath === '~/resume') {
            // Typeable names, so the listing is clickable
            return Object.keys(getResumeGroups()).map((title) => resolveTerminalFile(title, false) || slugTerminalName(title));
          }

          if (currentTerminalPath === '~/projects' || currentTerminalPath === '~/portfolio') {
            return Object.entries(getPortfolioProjects()).map(([name, item]) => `${name.padEnd(20)} ${getTerminalText('h4', '', item)}`);
          }

          if (currentTerminalPath === '~/contact') {
            // The details themselves (with links): bare labels would look clickable but are not sections
            return getContactLines().filter((line) => !/^use /i.test(line));
          }

          if (currentTerminalPath === '~/journey') {
            return getJourneyLines().filter((line) => !/^use /i.test(line));
          }

          if (currentTerminalPath === '~/skills') {
            return getTerminalTexts('#hero .tech-chip');
          }

          return getTerminalFileNames();

        case 'tree':
        case 'find':
          return ['.', ...getTerminalFileNames().map((fileName) => `./${fileName}`)];

        case 'pwd':
          return [`/home/azmain/website${currentTerminalPath.replace('~', '')}`];

        case 'whoami':
          return ['azmain-kabir'];

        case 'uname':
          return ['Azmain website-shell'];

        case 'date':
          return [new Date().toLocaleString()];

        case 'history':
          return terminalHistory.length ? terminalHistory.map((item, index) => `${index + 1}  ${item}`) : ['history is empty'];

        case 'echo':
          return [args.join(' ')];

        case 'cat': {
          if (!args.length) return ['usage: cat <section>', `try: cat ${getTerminalFileNames().slice(0, 6).join(' | cat ')}`];
          const file = resolveTerminalFile(args.join(' ')) || resolveTerminalFile(args[0]);
          if (file) return readTerminalFile(file);
          const close = suggestTerminalFiles(args[0]);
          return [`cat: ${args.join(' ')}: no such portfolio file`, close.length ? `try: cat ${close.join(' | cat ')}` : `try: cat ${getTerminalFileNames().slice(0, 6).join(' | cat ')}`];
        }

        case 'grep': {
          const term = (args[0] || '').toLowerCase();
          if (!term) return ['usage: grep <term> [section]'];

          const fileArg = args.slice(1).join(' ');
          const file = fileArg ? resolveTerminalFile(fileArg) : null;
          if (fileArg && !file) return [`grep: ${fileArg}: no such section`, `try: grep ${term} ${getTerminalFileNames().slice(0, 4).join(' | ')}`];
          const filesToSearch = file ? [file] : getTerminalFileNames();
          const matches = [];

          filesToSearch.forEach((fileName) => {
            readTerminalFile(fileName).forEach((line) => {
              if (line.toLowerCase().includes(term)) {
                matches.push(`${fileName}: ${line}`);
              }
            });
          });

          return matches.length ? matches : [`grep: no matches for "${term}"`];
        }

        case 'cd': {
          const typed = (args.join(' ') || '~').toLowerCase();
          const routes = getTerminalRoutes();
          const target = ['~', 'home', '..', '~/', '/'].includes(typed) ? typed.replace(/^(~\/|\/)$/, '~') : resolveTerminalFile(typed);

          if (!target || !routes[target]) {
            return [`cd: ${args.join(' ')}: no such section`, `try: cd ${getTerminalFileNames().slice(0, 6).join(', cd ')}`];
          }

          currentTerminalPath = target === '~' || target === 'home' || target === '..' ? '~' : `~/${target}`;
          syncTerminalPrompt();
          if (target === 'projects' || target === 'portfolio') showAllPortfolioItems();
          scrollTerminalTo(routes[target]);
          return [`navigating to ${target === '~' || target === '..' ? 'home' : target}`];
        }

        case 'open': {
          const typed = args.join(' ').toLowerCase();
          const links = getTerminalExternalLinks();
          const routes = getTerminalRoutes();
          const target = links[typed] || getPortfolioProjects()[typed] ? typed : (resolveTerminalFile(typed) || typed);

          if (links[target]) {
            window.open(links[target], '_blank', 'noopener,noreferrer');
            return [`opening ${target}`];
          }

          const project = getPortfolioProjects()[target];
          if (project) {
            const opened = openPortfolioProject(project);
            return opened ? [`opening ${target} (${opened})`] : [`open: ${target}: nothing to open`];
          }

          if (routes[target]) {
            if (target === 'projects' || target === 'portfolio') showAllPortfolioItems();
            scrollTerminalTo(routes[target]);
            return [`opening ${target}`];
          }

          return [`usage: open ${Object.keys(links).join(' | ')} | ${getTerminalFileNames().slice(0, 6).join(' | ')} | <project>`, `projects: ${Object.keys(getPortfolioProjects()).join(', ')}`];
        }

        case 'sudo':
          return ['permission denied: this portfolio does not need sudo'];

        default: {
          // Not a command: a plural/singular or a unique start of a section name still reads it (edu, exp)
          const guess = resolveTerminalFile(parts.join(' ')) || resolveTerminalFile(command);
          if (guess) return readTerminalFile(guess);
          const close = suggestTerminalFiles(command);
          return [
            `${command}: command not found`,
            close.length ? `try: ${close.join(', ')}` : getTerminalTryLine()
          ];
        }
      }
    }

    /*
     * Suggestions without layout changes:
     * - ghost text after the cursor shows the best completion (fish-style); Tab or → accepts it
     * - the guide panel's one-line hint names it and a few alternatives
     * Nothing here changes height, so the prompt never moves while typing.
     */
    const terminalSuggestHint = heroTerminal.querySelector('.term-suggest-hint');
    const terminalGhostTyped = heroTerminal.querySelector('.term-ghost-typed');
    const terminalGhostRest = heroTerminal.querySelector('.term-ghost-rest');
    const terminalShortcuts = Array.from(heroTerminal.querySelectorAll('.hero-console-shortcuts button'));
    const terminalArgCommands = ['cat', 'cd', 'open', 'grep', 'man', 'echo'];
    const terminalFineInput = window.matchMedia('(pointer: fine)');
    let terminalOnBeforeRun = () => {};

    const getTerminalCompletions = (value) => {
      const parts = tokenizeTerminalCommand(value);
      const endsWithSpace = /\s$/.test(value);
      const active = endsWithSpace ? '' : (parts[parts.length - 1] || '');
      const isFirstWord = parts.length === 0 || (parts.length === 1 && !endsWithSpace);
      const command = (parts[0] || '').toLowerCase();
      const files = [...getTerminalFileNames(), ...getTerminalFileNames(true)];
      let pool;

      if (isFirstWord) {
        pool = [...terminalCommands, ...files];
      } else if (command === 'cd') {
        pool = [...files, '..'];
      } else if (command === 'open') {
        pool = [...Object.keys(getTerminalExternalLinks()), ...Object.keys(getPortfolioProjects()), ...files];
      } else if (command === 'cat' || command === 'grep') {
        pool = files;
      } else {
        pool = [];
      }

      const needle = active.toLowerCase();
      const matches = [...new Set(pool)].filter((candidate) => candidate.startsWith(needle) && candidate !== needle && (needle || !isFirstWord));
      return { active, matches };
    }

    const getTerminalSuggestion = () => {
      if (!heroTerminalInput) return null;
      const value = heroTerminalInput.value;
      const caretAtEnd = heroTerminalInput.selectionStart === value.length;
      if (!value.trim() || !caretAtEnd) return null;
      const { active, matches } = getTerminalCompletions(value);
      return matches.length ? { active, matches } : null;
    }

    const updateTerminalSuggestions = () => {
      if (!heroTerminalInput) return;
      const value = heroTerminalInput.value;
      const suggestion = getTerminalSuggestion();
      const overflowing = heroTerminalInput.scrollWidth > heroTerminalInput.clientWidth + 1;

      if (terminalGhostTyped && terminalGhostRest) {
        terminalGhostTyped.textContent = value;
        terminalGhostRest.textContent = suggestion && !overflowing ? suggestion.matches[0].slice(suggestion.active.length) : '';
      }

      if (!terminalSuggestHint) return;
      if (!value.trim()) {
        terminalSuggestHint.textContent = terminalFineInput.matches ? 'Enter to run · Tab to complete · ↑ history' : 'Tap one · swipe → to complete';
      } else if (suggestion) {
        const [best, ...others] = suggestion.matches;
        const also = others.length ? ` · also ${others.slice(0, 4).join(', ')}${others.length > 4 ? '…' : ''}` : '';
        terminalSuggestHint.textContent = `${terminalFineInput.matches ? 'Tab ⇥' : 'Swipe → for'} ${best}${also}`;
      } else {
        terminalSuggestHint.textContent = 'Press Enter to run';
      }
    }

    const acceptTerminalSuggestion = () => {
      const suggestion = getTerminalSuggestion();
      if (!suggestion) return false;
      const match = suggestion.matches[0];
      const value = heroTerminalInput.value;
      heroTerminalInput.value = `${value.slice(0, value.length - suggestion.active.length)}${match}${terminalArgCommands.includes(match) ? ' ' : ''}`;
      moveTerminalCaretToEnd();
      updateTerminalSuggestions();
      return true;
    }

    // Clicking anywhere on the screen puts the cursor in the prompt (unless you're selecting text or clicking a link-like item)
    heroTerminalScreen?.addEventListener('click', (event) => {
      if (event.target.closest('button, a, input')) return;
      if (String(window.getSelection ? window.getSelection() : '').length) return;
      heroTerminalInput.focus({ preventScroll: true });
    });

    heroTerminal.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!heroTerminalInput) return;

      const rawCommand = heroTerminalInput.value.trim();
      const promptPath = currentTerminalPath;
      terminalOnBeforeRun();

      if (!rawCommand) {
        appendTerminalEntry(promptPath, '');
        return;
      }

      terminalHistory.push(rawCommand);
      terminalHistoryIndex = terminalHistory.length;
      heroTerminalInput.value = '';

      if (rawCommand.toLowerCase() === 'clear') {
        clearTerminalScreen();
        updateTerminalSuggestions();
        return;
      }

      const command = (tokenizeTerminalCommand(rawCommand)[0] || '').toLowerCase();
      appendTerminalEntry(promptPath, rawCommand, runTerminalCommand(rawCommand), command);
      updateTerminalSuggestions();
    });

    heroTerminalInput?.addEventListener('input', updateTerminalSuggestions);

    heroTerminalInput?.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        terminalHistoryIndex = Math.max(terminalHistoryIndex - 1, 0);
        heroTerminalInput.value = terminalHistory[terminalHistoryIndex] || '';
        moveTerminalCaretToEnd();
        updateTerminalSuggestions();
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        terminalHistoryIndex = Math.min(terminalHistoryIndex + 1, terminalHistory.length);
        heroTerminalInput.value = terminalHistory[terminalHistoryIndex] || '';
        moveTerminalCaretToEnd();
        updateTerminalSuggestions();
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        acceptTerminalSuggestion();
      }

      // → at the end of the line accepts the ghost suggestion, like fish
      if (event.key === 'ArrowRight' && heroTerminalInput.selectionStart === heroTerminalInput.value.length) {
        if (acceptTerminalSuggestion()) event.preventDefault();
      }
    });

    heroTerminalInput?.addEventListener('keyup', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End') updateTerminalSuggestions();
    });

    // Touch screens have no Tab: a quick swipe right along the prompt line accepts the suggestion
    const terminalCommandLine = heroTerminal.querySelector('.hero-console-command-line');
    let terminalSwipe = null;
    terminalCommandLine?.addEventListener('touchstart', (event) => {
      const touch = event.touches.length === 1 ? event.touches[0] : null;
      terminalSwipe = touch ? { x: touch.clientX, y: touch.clientY, time: event.timeStamp } : null;
    }, { passive: true });
    terminalCommandLine?.addEventListener('touchcancel', () => { terminalSwipe = null; }, { passive: true });
    terminalCommandLine?.addEventListener('touchend', (event) => {
      const start = terminalSwipe;
      terminalSwipe = null;
      const touch = event.changedTouches[0];
      if (!start || !touch) return;
      const dx = touch.clientX - start.x;
      const dy = Math.abs(touch.clientY - start.y);
      if (dx < 36 || dy > dx * 0.6 || event.timeStamp - start.time > 700) return;
      // A swipe can move the caret: put it back at the end, then complete
      moveTerminalCaretToEnd();
      if (acceptTerminalSuggestion()) {
        event.preventDefault(); // no tap/click after the swipe
        if (navigator.vibrate) navigator.vibrate(8);
      }
    });

    // Quick commands (and clickable ls names): type the command visibly so people learn it, then run it
    const submitTerminalCommand = () => {
      if (typeof heroTerminal.requestSubmit === 'function') {
        heroTerminal.requestSubmit();
      } else {
        heroTerminal.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    }

    let terminalTyping = false;
    terminalRunCommand = (command) => {
      if (terminalTyping || !heroTerminalInput) return;
      terminalOnBeforeRun();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        heroTerminalInput.value = command;
        submitTerminalCommand();
        return;
      }

      terminalTyping = true;
      terminalShortcuts.forEach((button) => { button.disabled = true; });
      let typed = 0;
      heroTerminalInput.value = '';
      const typeNext = () => {
        typed += 1;
        heroTerminalInput.value = command.slice(0, typed);
        updateTerminalSuggestions();
        if (typed < command.length) {
          setTimeout(typeNext, 38);
          return;
        }
        setTimeout(() => {
          submitTerminalCommand();
          terminalTyping = false;
          terminalShortcuts.forEach((button) => { button.disabled = false; });
        }, 170);
      };
      typeNext();
    }

    terminalShortcuts.forEach((button) => {
      button.addEventListener('click', () => terminalRunCommand(button.dataset.command));
    });

    /**
     * Terminal window
     * - Opens out of the launch button, boots, and closes/minimizes back into it.
     * - Sticky: while open or minimized, scrolling past the hero moves it into a floating dock
     *   (bottom-right). Minimized becomes a pill that follows you; close removes it entirely.
     * - The floating window (title bar) and the pill can be dragged; they stay inside the viewport.
     */
    const terminalWindow = select('#hero-terminal-window');
    const terminalLaunch = select('#hero-terminal-launch');
    const terminalSlot = select('.hero-terminal-slot');
    const terminalDock = select('#terminal-dock');
    const terminalPillWrap = select('.terminal-pill-wrap');
    const terminalPill = terminalPillWrap ? terminalPillWrap.querySelector('.terminal-pill') : null;
    const terminalPillClose = terminalPillWrap ? terminalPillWrap.querySelector('.terminal-pill-close') : null;
    if (terminalWindow && terminalLaunch && terminalSlot && terminalDock && terminalPill && terminalPillClose) {
      const terminalLaunchText = terminalLaunch.querySelector('.terminal-launch-text');
      const terminalZoom = terminalWindow.querySelector('.light-zoom');
      const terminalBar = terminalWindow.querySelector('.tech-panel-bar');
      const terminalHero = select('#hero');
      const terminalHeader = select('#header');
      const terminalMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const terminalFinePointer = window.matchMedia('(pointer: fine)');
      const terminalPhone = window.matchMedia('(max-width: 767px)');
      let terminalState = 'closed'; // closed | minimized | open
      let terminalInDock = false; // like a Dock icon: once opened, the pill stays while scrolling, even after close
      let terminalDocked = false;
      let terminalAnim = null; // the running open/close animation
      let terminalAnimDone = null; // its completion step, run early if the user interrupts
      let terminalBootTimers = [];
      let terminalDockPos = null; // { right, bottom } once the user has dragged it
      let terminalHeroOffset = { x: 0, y: 0 }; // where it was dragged to inside the hero (CSS translate)

      const animateOk = () => !terminalMotion.matches && typeof terminalWindow.animate === 'function';

      const clearTerminalBoot = () => {
        terminalBootTimers.forEach(clearTimeout);
        terminalBootTimers = [];
        terminalWindow.classList.remove('is-booting');
      };

      const terminalLoginStamp = () => {
        const now = new Date();
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `Last login: ${days[now.getDay()]} ${months[now.getMonth()]} ${now.getDate()} ${now.toTimeString().slice(0, 8)} on ttys001`;
      };

      // Fresh session: login line, short init with a progress bar, then the welcome banner
      const bootTerminal = () => {
        clearTerminalBoot();
        clearTerminalScreen();
        const login = terminalLoginStamp();
        if (terminalMotion.matches) {
          appendTerminalSystem([login]);
          return;
        }

        terminalWindow.classList.add('is-booting');
        const later = (ms, fn) => terminalBootTimers.push(setTimeout(fn, ms));
        let initLine = null;
        let barLine = null;
        later(260, () => appendTerminalSystem([login]));
        later(480, () => { initLine = appendTerminalSystem(['Initializing portfolio shell...']); });
        for (let step = 0; step <= 10; step += 1) {
          later(600 + (step * 55), () => {
            const bar = `[${'█'.repeat(step)}${'░'.repeat(10 - step)}] ${step * 10}%`;
            if (barLine) barLine.textContent = bar;
            else barLine = appendTerminalSystem([bar], 'is-progress');
          });
        }
        later(600 + (11 * 55) + 200, () => {
          if (initLine) initLine.remove();
          if (barLine) barLine.remove();
          terminalWindow.classList.remove('is-booting');
        });
      };

      const setTerminalExpanded = (isExpanded) => {
        terminalWindow.classList.toggle('is-expanded', isExpanded);
        terminalZoom.setAttribute('aria-pressed', String(isExpanded));
        terminalZoom.setAttribute('aria-label', isExpanded ? 'Shrink terminal' : 'Expand terminal');
        terminalZoom.title = isExpanded ? 'Shrink' : 'Expand';
      };

      const resetTerminalSession = () => {
        clearTerminalBoot();
        terminalHistory.length = 0;
        terminalHistoryIndex = 0;
        currentTerminalPath = '~';
        syncTerminalPrompt();
        heroTerminalInput.value = '';
        clearTerminalScreen();
        setTerminalExpanded(false);
        updateTerminalSuggestions();
      };

      // Where the window flies to/from: the pill while floating, otherwise the launch button
      const terminalAnchor = () => (terminalDocked ? terminalPill : terminalLaunch);

      // Transform that maps the window onto the anchor (window uses top-left origin)
      const terminalAnchorTransform = () => {
        const win = terminalWindow.getBoundingClientRect();
        const target = terminalAnchor().getBoundingClientRect();
        return `translate(${target.left - win.left}px, ${target.top - win.top}px) scale(${target.width / win.width}, ${target.height / win.height})`;
      };

      const syncTerminalChrome = () => {
        const isOpen = terminalState === 'open';
        terminalLaunch.setAttribute('aria-expanded', String(isOpen));
        terminalLaunch.classList.toggle('is-running', terminalState !== 'closed');
        terminalLaunchText.textContent = isOpen ? 'Hide Terminal' : (terminalState === 'minimized' ? 'Show Terminal' : 'Open Terminal');

        // Pill = Dock icon. Green dot only while a session is alive (minimized); closed = no dot, starts fresh
        const showPill = terminalDocked && terminalState !== 'open';
        terminalPillWrap.classList.toggle('is-visible', showPill);
        terminalPill.classList.toggle('is-running', terminalState === 'minimized');
        terminalPill.setAttribute('aria-label', terminalState === 'minimized' ? 'Restore terminal' : 'Open terminal');
        terminalPill.title = terminalState === 'minimized' ? 'Restore terminal' : 'Open terminal';
        [terminalPill, terminalPillClose].forEach((button) => {
          button.tabIndex = showPill ? 0 : -1;
          button.setAttribute('aria-hidden', String(!showPill));
        });
        terminalBar.title = terminalDocked ? 'Drag to move' : 'Drag to move · double-click to put back';
      };

      // ---- Floating position: kept inside the viewport, clear of the side nav and the top corner buttons
      const defaultDockPos = () => (terminalPhone.matches ? { right: 12, bottom: 64 } : { right: 20, bottom: 68 });

      const clampDockPos = (pos) => {
        const width = terminalWindow.offsetWidth;
        const height = terminalWindow.offsetHeight;
        const viewportWidth = document.documentElement.clientWidth;
        // Visual viewport = the part not covered by the on-screen keyboard (phones)
        const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
        const sideNav = terminalHeader && window.innerWidth >= 993 ? Math.max(terminalHeader.getBoundingClientRect().right, 0) : 0;
        const pad = 8;
        const topClear = 70; // dark-mode toggle and mobile menu button live up there
        return {
          right: Math.max(pad, Math.min(pos.right, viewportWidth - width - sideNav - pad)),
          bottom: Math.max(pad, Math.min(pos.bottom, viewportHeight - height - topClear))
        };
      };

      const placeDock = () => {
        if (!terminalDocked || terminalWindow.hidden) return;
        const pos = clampDockPos(terminalDockPos || defaultDockPos());
        // Lift the floating window above the on-screen keyboard while typing on a phone
        const viewport = window.visualViewport;
        const keyboardInset = viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
        terminalDock.style.right = `${pos.right}px`;
        terminalDock.style.bottom = `${pos.bottom + keyboardInset}px`;
      };

      // ---- In the hero: the window keeps its place in the layout and is moved with CSS translate
      // (separate from transform, so the open/close animations still work). It stays inside the hero
      // (which clips) and clear of the side nav; while dragging it also stays inside the viewport.
      const applyHeroOffset = () => {
        const { x, y } = terminalHeroOffset;
        terminalWindow.style.translate = !terminalDocked && (x || y) ? `${x}px ${y}px` : '';
        terminalWindow.classList.toggle('is-moved', !terminalDocked && Boolean(x || y));
      };

      const heroOffsetBounds = (rect, withViewport) => {
        const hero = terminalHero.getBoundingClientRect();
        const pad = 8;
        const sideNav = terminalHeader && window.innerWidth >= 993 ? Math.max(terminalHeader.getBoundingClientRect().right, 0) : 0;
        const viewportWidth = document.documentElement.clientWidth;
        let left = Math.max(hero.left, sideNav) + pad;
        let right = Math.min(hero.right, viewportWidth) - pad;
        let top = hero.top + pad;
        let bottom = hero.bottom - pad;
        if (withViewport) {
          const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
          top = Math.max(top, 70); // dark-mode toggle and mobile menu button live up there
          bottom = Math.min(bottom, viewportHeight - pad);
          // Already partly off screen (e.g. below the fold on a phone)? Don't snap it; just don't let it go further
          left = Math.min(left, rect.left);
          right = Math.max(right, rect.right);
          top = Math.min(top, rect.top);
          bottom = Math.max(bottom, rect.bottom);
        }
        return { left, right, top, bottom };
      };

      // Clamp an offset (relative to the window's home spot) so the window stays in bounds
      const clampHeroOffset = (offset, withViewport) => {
        const rect = terminalWindow.getBoundingClientRect();
        const home = {
          left: rect.left - terminalHeroOffset.x,
          top: rect.top - terminalHeroOffset.y
        };
        const cur = {
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom
        };
        const b = heroOffsetBounds(cur, withViewport);
        const fit = (value, min, max) => (max < min ? min : Math.max(min, Math.min(value, max)));
        return {
          x: Math.round(fit(offset.x, b.left - home.left, b.right - rect.width - home.left)),
          y: Math.round(fit(offset.y, b.top - home.top, b.bottom - rect.height - home.top))
        };
      };

      const keepHeroOffsetInBounds = () => {
        if (terminalDocked || terminalWindow.hidden || !(terminalHeroOffset.x || terminalHeroOffset.y)) return;
        terminalHeroOffset = clampHeroOffset(terminalHeroOffset, false);
        applyHeroOffset();
      };

      const resetHeroOffset = (animate) => {
        if (!(terminalHeroOffset.x || terminalHeroOffset.y)) return;
        const from = terminalWindow.style.translate;
        terminalHeroOffset = { x: 0, y: 0 };
        applyHeroOffset();
        if (animate && animateOk() && from && typeof terminalWindow.animate === 'function') {
          terminalWindow.animate([{ translate: from }, { translate: '0px 0px' }], {
            duration: 320,
            easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)'
          });
        }
      };

      // Keep the inline window on screen if it opened below the fold (phones/tablets, where it sits in the flow)
      const keepTerminalInView = () => {
        if (terminalDocked || terminalWindow.hidden) return;
        const rect = terminalWindow.getBoundingClientRect();
        const overflow = rect.bottom - (window.innerHeight - 16);
        if (overflow > 0) {
          window.scrollBy({ top: Math.min(overflow, rect.top - 16), behavior: terminalMotion.matches ? 'auto' : 'smooth' });
        }
      };

      const bounce = (element) => {
        if (!animateOk()) return;
        element.animate([
          { transform: 'scale(1)' },
          { transform: 'scale(0.92)', offset: 0.35 },
          { transform: 'scale(1.04)', offset: 0.7 },
          { transform: 'scale(1)' }
        ], { duration: 380, easing: 'ease-out' });
      };

      // ---- Dock / undock as the hero scrolls out of / back into view
      const setTerminalDocked = (shouldDock) => {
        if (shouldDock === terminalDocked) return;
        const inputHadFocus = document.activeElement === heroTerminalInput;
        terminalDocked = shouldDock;

        if (shouldDock) {
          // On stacked layouts the window takes up space in the hero; hold that space so the page doesn't jump
          if (!terminalWindow.hidden && getComputedStyle(terminalWindow).position !== 'absolute') {
            terminalSlot.style.minHeight = `${terminalSlot.offsetHeight}px`;
          }
          terminalDock.appendChild(terminalWindow);
          terminalWindow.classList.add('is-docked');
          applyHeroOffset();

          // Phones: tuck straight into the pill so the floating window never covers the page by surprise
          if (terminalState === 'open' && terminalPhone.matches) {
            terminalWindow.hidden = true;
            terminalState = 'minimized';
          }
          placeDock();

          if (terminalState === 'open' && animateOk()) {
            terminalWindow.style.transformOrigin = '100% 100%';
            terminalWindow.animate([
              { opacity: 0, transform: 'translateY(18px) scale(0.94)' },
              { opacity: 1, transform: 'none' }
            ], { duration: 300, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }).onfinish = () => {
              terminalWindow.style.transformOrigin = '';
            };
          }
        } else {
          terminalSlot.appendChild(terminalWindow);
          terminalSlot.style.minHeight = '';
          terminalWindow.classList.remove('is-docked');
          terminalDock.style.right = '';
          terminalDock.style.bottom = '';
          applyHeroOffset();
          keepHeroOffsetInBounds();

          if (terminalState === 'open' && animateOk()) {
            terminalWindow.animate([
              { opacity: 0, transform: 'scale(0.97)' },
              { opacity: 1, transform: 'none' }
            ], { duration: 220, easing: 'ease-out' });
          }
        }

        syncTerminalChrome();
        if (inputHadFocus && !terminalWindow.hidden) heroTerminalInput.focus({ preventScroll: true });
      };

      // Hysteresis (45% / 55%) so it doesn't flicker at the boundary
      const updateTerminalDocking = () => {
        if (terminalAnim) return;
        if (!terminalInDock) {
          setTerminalDocked(false);
          return;
        }
        const heroBottom = terminalHero.getBoundingClientRect().bottom;
        const viewportHeight = window.innerHeight;
        if (!terminalDocked && heroBottom < viewportHeight * 0.45) setTerminalDocked(true);
        else if (terminalDocked && heroBottom > viewportHeight * 0.55) setTerminalDocked(false);
      };

      let terminalScrollFrame = null;
      const queueTerminalDocking = () => {
        if (terminalScrollFrame) return;
        terminalScrollFrame = requestAnimationFrame(() => {
          terminalScrollFrame = null;
          updateTerminalDocking();
        });
      };
      window.addEventListener('scroll', queueTerminalDocking, { passive: true });
      window.addEventListener('resize', () => {
        queueTerminalDocking();
        placeDock();
        keepHeroOffsetInBounds();
      });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', placeDock);
      }

      // ---- Open / close / minimize
      // Only transform + opacity are animated (GPU-composited, no repaint per frame), and any click
      // mid-animation finishes the current one instantly instead of being ignored.
      const settleTerminalAnimation = () => {
        if (terminalAnim) {
          terminalAnim.onfinish = null;
          terminalAnim.cancel();
          terminalAnim = null;
        }
        const done = terminalAnimDone;
        terminalAnimDone = null;
        if (done) done();
      };

      const runTerminalAnimation = (keyframes, options, done) => {
        terminalWindow.style.transformOrigin = '0 0';
        terminalWindow.style.willChange = 'transform, opacity';
        terminalAnimDone = () => {
          terminalWindow.style.transformOrigin = '';
          terminalWindow.style.willChange = '';
          done();
        };
        terminalAnim = terminalWindow.animate(keyframes, options);
        terminalAnim.onfinish = () => {
          terminalAnim = null;
          const finish = terminalAnimDone;
          terminalAnimDone = null;
          if (finish) finish();
        };
      };

      const openTerminal = () => {
        settleTerminalAnimation();
        if (terminalState === 'open') return;
        const isFresh = terminalState === 'closed';
        const from = animateOk() ? terminalAnchor() : null;
        terminalWindow.hidden = false;
        terminalState = 'open';
        terminalInDock = true;
        placeDock();
        if (isFresh) bootTerminal();

        const finish = () => {
          keepTerminalInView();
          if (terminalFinePointer.matches) heroTerminalInput.focus({ preventScroll: true });
          updateTerminalDocking();
        };

        if (!from) {
          syncTerminalChrome();
          finish();
          return;
        }

        const fromTransform = terminalAnchorTransform();
        syncTerminalChrome(); // the pill fades out as the window springs out of it
        // Springs out of the anchor with a small overshoot, then settles
        runTerminalAnimation([
          { transform: fromTransform, opacity: 0 },
          { offset: 0.6, transform: 'translate(0, 0) scale(1.012, 1.018)', opacity: 1 },
          { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 }
        ], { duration: 420, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }, finish);

        // Contents fade in a beat later so the frame lands first
        terminalWindow.querySelectorAll('.tech-panel-bar, .hero-console').forEach((part, index) => {
          part.animate([
            { opacity: 0, transform: 'translateY(4px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ], { duration: 220, delay: 120 + (index * 50), easing: 'ease-out', fill: 'backwards' });
        });
      };

      // Close ends the session (pill stays, no dot, next open boots fresh); minimize keeps it (green dot, resumes)
      const shutTerminal = (nextState) => {
        settleTerminalAnimation();
        if (terminalState !== 'open') return;
        const hadFocus = terminalWindow.contains(document.activeElement);
        const anchor = terminalAnchor();
        const toTransform = animateOk() ? terminalAnchorTransform() : null;

        // Buttons and pill react immediately; the window catches up
        terminalState = nextState;
        syncTerminalChrome();

        const finish = () => {
          terminalWindow.hidden = true;
          if (nextState === 'closed') {
            resetTerminalSession();
            resetHeroOffset(false); // a fresh session opens in its usual spot
          }
          bounce(anchor);
          if (hadFocus) {
            const focusTarget = terminalPillWrap.classList.contains('is-visible') ? terminalPill : terminalLaunch;
            focusTarget.focus({ preventScroll: true });
          }
        };

        if (!toTransform) {
          finish();
          return;
        }

        runTerminalAnimation([
          { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
          { offset: 0.75, opacity: 0.85 },
          { transform: toTransform, opacity: 0 }
        ], { duration: 280, easing: 'cubic-bezier(0.4, 0, 0.9, 0.6)' }, finish);
      };

      // Pill × : quit completely. Ends the session (like the red light) and removes the pill.
      const quitTerminal = () => {
        settleTerminalAnimation();
        const pillHadFocus = terminalPillWrap.contains(document.activeElement);
        terminalWindow.hidden = true;
        terminalState = 'closed';
        terminalInDock = false;
        terminalDockPos = null;
        resetTerminalSession();
        resetHeroOffset(false);
        setTerminalDocked(false);
        syncTerminalChrome();
        if (pillHadFocus) terminalLaunch.focus({ preventScroll: true });
      };

      terminalLaunch.addEventListener('click', () => {
        if (terminalState === 'open') {
          shutTerminal('minimized');
        } else {
          openTerminal();
        }
      });

      terminalPill.addEventListener('click', openTerminal);
      terminalPillClose.addEventListener('click', quitTerminal);

      terminalWindow.querySelector('.light-close').addEventListener('click', () => shutTerminal('closed'));
      terminalWindow.querySelector('.light-minimize').addEventListener('click', () => shutTerminal('minimized'));

      terminalZoom.addEventListener('click', () => {
        const isExpanded = !terminalWindow.classList.contains('is-expanded');
        setTerminalExpanded(isExpanded);
        // Taller window may now poke past an edge: re-clamp after the height transition
        setTimeout(() => {
          placeDock();
          keepHeroOffsetInBounds();
          if (isExpanded) keepTerminalInView();
        }, 460);
      });

      terminalWindow.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          shutTerminal('minimized');
        }
      });

      // ---- Dragging (mouse, pen and touch via pointer events): floating, or inside the hero
      const startTerminalDrag = (event) => {
        if (terminalAnim || terminalWindow.hidden || (event.pointerType === 'mouse' && event.button !== 0)) return;
        if (event.target.closest('.tech-light')) return; // the traffic lights stay clickable
        const handle = event.currentTarget;
        const startX = event.clientX;
        const startY = event.clientY;
        const docked = terminalDocked;
        const start = docked ? clampDockPos(terminalDockPos || defaultDockPos()) : { ...terminalHeroOffset };
        let moved = false;

        const onMove = (moveEvent) => {
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;
          if (!moved) {
            if (Math.hypot(dx, dy) < 5) return; // small wobble = still a click/tap
            moved = true;
            (docked ? terminalDock : terminalWindow).classList.add('is-dragging');
          }
          if (docked) {
            terminalDockPos = clampDockPos({ right: start.right - dx, bottom: start.bottom - dy });
            placeDock();
          } else {
            terminalHeroOffset = clampHeroOffset({ x: start.x + dx, y: start.y + dy }, true);
            applyHeroOffset();
          }
        };

        const onEnd = () => {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onEnd);
          handle.removeEventListener('pointercancel', onEnd);
          terminalDock.classList.remove('is-dragging');
          terminalWindow.classList.remove('is-dragging');
        };

        if (handle.setPointerCapture) handle.setPointerCapture(event.pointerId);
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onEnd);
        handle.addEventListener('pointercancel', onEnd);
      };

      // Double-click the title bar in the hero: glide back to its usual spot
      terminalBar.addEventListener('dblclick', (event) => {
        if (terminalDocked || event.target.closest('.tech-light')) return;
        resetHeroOffset(true);
      });

      terminalBar.addEventListener('pointerdown', startTerminalDrag);

      // Typing a quick command cancels an unfinished boot animation
      terminalOnBeforeRun = clearTerminalBoot;

      syncTerminalChrome();
    }

    if (heroTerminalOutput && !heroTerminalOutput.children.length && !select('#hero-terminal-launch')) {
      appendTerminalSystem(getDefaultTerminalLines(), 'is-welcome');
    }
    syncTerminalPrompt();
    updateTerminalSuggestions();
  }

  /**
   * Resume zipper reveal
   */
  const resumeContent = select('#resume-content');
  const resumeHandle = select('#resume-toggle');
  const resumeZip = select('.resume-zip');
  if (resumeContent && resumeHandle && resumeZip) {
    const resumeAction = select('#resume-action');
    const resumeActionText = resumeAction ? resumeAction.querySelector('.resume-action-text') : null;
    const resumeActionWrap = select('.resume-action-wrap');
    const resumeSection = select('#resume');
    const resumeList = resumeContent.querySelector('.resume-list');
    const resumeReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let resumeBalanceColumns = [];
    let resumeSectionGroups = [];
    let resumeProgress = 0;
    let resumeDrawnHeight = 0;     // revealed height last drawn: its change moves the zipper teeth
    let isDraggingResume = false;
    let didDragResume = false;
    let resumeGrabY = 0;           // where the slider was grabbed
    let resumePointerY = 0;
    let resumeContentTop = 0;      // top of the resume in the page; it doesn't move during a drag
    let previousRootOverflowAnchor = '';
    let previousBodyOverflowAnchor = '';
    let previousRootScrollBehavior = '';
    let previousRootOverscroll = '';

    const clampResumeProgress = (value) => Math.min(Math.max(value, 0), 1);

    // While dragging, both heights are fixed: read them once, not on every move (each read forces a layout)
    let resumeHeightsCache = null;

    const resumeCollapsedHeight = () => {
      if (resumeHeightsCache) return resumeHeightsCache.collapsed;
      const collapsedHeight = getComputedStyle(resumeContent).getPropertyValue('--resume-collapsed-height');
      return parseFloat(collapsedHeight) || 780;
    }

    const resumeExpandedHeight = () => (resumeHeightsCache ? resumeHeightsCache.expanded : resumeContent.scrollHeight);

    const refreshResumeAos = () => {
      if (typeof AOS !== 'undefined') {
        requestAnimationFrame(() => AOS.refresh());
      }
    }

    const buildResumeSectionGroups = () => {
      if (!resumeList || resumeSectionGroups.length) return;

      let currentGroup = null;

      Array.from(resumeList.childNodes).forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('resume-title')) {
          currentGroup = document.createElement('div');
          currentGroup.className = 'resume-section-group';
          resumeList.insertBefore(currentGroup, node);
          currentGroup.appendChild(node);
          resumeSectionGroups.push(currentGroup);
          return;
        }

        if (currentGroup) {
          currentGroup.appendChild(node);
        }
      });

      const finalGroup = resumeSectionGroups[resumeSectionGroups.length - 1];
      if (finalGroup) {
        finalGroup.classList.add('is-final-section');
      }
    }

    const restoreResumeListOrder = () => {
      if (!resumeList) return;

      resumeList.classList.remove('is-balanced');
      resumeSectionGroups.forEach((group) => resumeList.appendChild(group));
      resumeBalanceColumns.forEach((column) => column.remove());
      resumeBalanceColumns = [];
    }

    const resumeGroupHeight = (group) => {
      const style = getComputedStyle(group);
      return group.getBoundingClientRect().height + parseFloat(style.marginTop || 0) + parseFloat(style.marginBottom || 0);
    }

    const balanceResumeSections = () => {
      if (!resumeList || !resumeSectionGroups.length) return;

      restoreResumeListOrder();

      if (window.innerWidth < 992) return;

      const leftColumn = document.createElement('div');
      const rightColumn = document.createElement('div');
      leftColumn.className = 'resume-balance-column';
      rightColumn.className = 'resume-balance-column';
      resumeBalanceColumns = [leftColumn, rightColumn];

      resumeList.replaceChildren(leftColumn, rightColumn);
      resumeList.classList.add('is-balanced');
      resumeSectionGroups.forEach((group) => leftColumn.appendChild(group));

      const groupHeights = resumeSectionGroups.map((group) => resumeGroupHeight(group));
      const totalHeight = groupHeights.reduce((sum, height) => sum + height, 0);
      let bestSplitIndex = 1;
      let bestDifference = Number.POSITIVE_INFINITY;
      let leftHeight = 0;

      for (let index = 1; index < resumeSectionGroups.length; index += 1) {
        leftHeight += groupHeights[index - 1];
        const rightHeight = totalHeight - leftHeight;
        const difference = Math.abs(leftHeight - rightHeight);

        if (difference < bestDifference) {
          bestDifference = difference;
          bestSplitIndex = index;
        }
      }

      resumeSectionGroups.forEach((group, index) => {
        (index < bestSplitIndex ? leftColumn : rightColumn).appendChild(group);
      });
    }

    const clampPageScroll = (scrollTop) => {
      // the page's height is fixed while dragging or animating: read once then (reading it after each change
      // would make the browser lay the page out again on every frame)
      let pageHeight = resumeHeightsCache ? resumeHeightsCache.page : 0;
      if (!pageHeight) {
        pageHeight = document.documentElement.scrollHeight;
        if (resumeHeightsCache) resumeHeightsCache.page = pageHeight;
      }
      const maxPageScroll = Math.max(pageHeight - window.innerHeight, 0);
      return Math.min(Math.max(scrollTop, 0), maxPageScroll);
    }

    const blockResumeWheel = (event) => { if (event.cancelable) event.preventDefault(); };

    const disableResumeScrollAnchoring = () => {
      previousRootOverflowAnchor = document.documentElement.style.overflowAnchor;
      previousBodyOverflowAnchor = document.body.style.overflowAnchor;
      previousRootScrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.overflowAnchor = 'none';
      document.body.style.overflowAnchor = 'none';
      // The page scrolls smoothly elsewhere; while dragging it must follow the zipper at once, not glide behind it
      document.documentElement.style.scrollBehavior = 'auto';
      // and no browser gesture may take over mid-drag: pull to refresh, swipe back, the bounce at an end
      previousRootOverscroll = document.documentElement.style.overscrollBehavior;
      document.documentElement.style.overscrollBehavior = 'none';
      // a two-finger scroll (touchpad) or the wheel while holding would fight the drag's own scrolling; listened
      // to only during the drag, so normal scrolling elsewhere is never held up
      window.addEventListener('wheel', blockResumeWheel, { passive: false });
    }

    const restoreResumeScrollAnchoring = () => {
      document.documentElement.style.overflowAnchor = previousRootOverflowAnchor;
      document.body.style.overflowAnchor = previousBodyOverflowAnchor;
      document.documentElement.style.scrollBehavior = previousRootScrollBehavior;
      document.documentElement.style.overscrollBehavior = previousRootOverscroll;
      window.removeEventListener('wheel', blockResumeWheel, { passive: false });
    }

    /*
     * The half-open zipper along the bottom of the preview. Like cloth, each side starts flat at the edge
     * and curves down to one point in the middle, where the slider sits; below it the two rows of teeth
     * are locked into one closed chain. The resume is clipped to the same curve (--zip-clip). The teeth
     * are dashed strokes, so moving them is one number (--zip-phase); the drawing itself is rebuilt only
     * when the width changes.
     */
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const ZIP_ABOVE = 10;    // room above the flat edges for the teeth
    const ZIP_BELOW = 62;    // slider, pull tab and the closed chain below the point
    const ZIP_PERIOD = 6.4;  // one tooth and its gap, on the sides and in the closed chain
    let resumeZipWidth = 0;
    let resumeZipSvg = null;

    /*
     * The closed chain below the slider. At rest it shows a short stretch that fades out. While the slider
     * is held, the closed part of the resume under the cut is folded away, so the chain runs on through
     * that space all the way down, like the rest of a real zipper still locked together; let go and it is
     * short again. It unrolls quickly when grabbed instead of appearing all at once.
     */
    let zipChainParts = null;
    let zipChainDrawn = -1;
    let zipChainShown = ZIP_BELOW;
    let zipChainTarget = ZIP_BELOW;
    let zipChainFrame = null;
    let zipChainTime = 0;

    const drawZipChain = (length) => {
      if (!zipChainParts) return;
      const rounded = Math.round(length);
      if (rounded === zipChainDrawn) return;
      zipChainDrawn = rounded;
      const { tape, shadow, stitch, teeth, fade, mask, maskFill, half, apexY } = zipChainParts;
      const bottom = apexY + rounded;
      const fadeLength = Math.min(42, rounded * 0.65);
      const down = (x) => `M${x} ${apexY - 2}V${bottom}`;
      tape.setAttribute('height', rounded);
      shadow.setAttribute('height', rounded);
      stitch.setAttribute('d', `${down(half - 7.5)}${down(half + 7.5)}`);
      teeth.forEach(([path, x]) => path.setAttribute('d', down(x)));
      fade.setAttribute('y1', bottom - fadeLength);
      fade.setAttribute('y2', bottom);
      mask.setAttribute('height', bottom + 8);
      maskFill.setAttribute('height', bottom + 8);
    }

    const unrollZipChain = (now) => {
      zipChainFrame = null;
      const dt = Math.min(Math.max((now - zipChainTime) / 1000, 0), 0.05);
      zipChainTime = now;
      zipChainShown += (zipChainTarget - zipChainShown) * (1 - Math.exp(-dt / 0.09));
      if (Math.abs(zipChainTarget - zipChainShown) < 1) zipChainShown = zipChainTarget;
      drawZipChain(zipChainShown);
      if (zipChainShown !== zipChainTarget) zipChainFrame = requestAnimationFrame(unrollZipChain);
    }

    const setZipChainLength = (length) => {
      zipChainTarget = Math.max(length, ZIP_BELOW);
      // Growing unrolls (unless motion is reduced); shrinking (let go) follows the layout at once
      if (zipChainTarget < zipChainShown || resumeReducedMotion.matches) {
        if (zipChainFrame) cancelAnimationFrame(zipChainFrame);
        zipChainFrame = null;
        zipChainShown = zipChainTarget;
        drawZipChain(zipChainShown);
      } else if (!zipChainFrame && zipChainTarget !== zipChainShown) {
        zipChainTime = performance.now();
        zipChainFrame = requestAnimationFrame(unrollZipChain);
      }
    }

    const svgEl = (tag, attrs) => {
      const el = document.createElementNS(SVG_NS, tag);
      Object.keys(attrs).forEach((key) => el.setAttribute(key, attrs[key]));
      return el;
    }

    const updateResumeZipShape = () => {
      const width = resumeContent.clientWidth;
      if (!width || width === resumeZipWidth) return;
      resumeZipWidth = width;

      const half = width / 2;
      const depth = Math.round(Math.min(Math.max(half * 0.12, 20), 72));
      // How far the cut has dropped at x: flat at the sides, steepest into the point in the middle
      const drop = (x) => depth * Math.pow(Math.max(1 - (Math.abs(x - half) / half), 0), 2.4);
      resumeContent.style.setProperty('--zip-v-depth', `${depth}px`);

      // Clip the resume to the curve: across the top, then right edge -> point -> left edge along the cut
      const steps = 24;
      const side = []; // from the edge (x = 0) to the middle; `up` is the height above the point
      for (let i = 0; i <= steps; i += 1) {
        const x = (half * i) / steps;
        side.push([x, depth - drop(x)]);
      }
      const point = (x, up) => `${((x / width) * 100).toFixed(3)}% calc(100% - var(--zip-v-bottom) - ${up.toFixed(2)}px)`;
      const right = side.slice(0, -1).map(([x, up]) => point(width - x, up));
      const left = side.slice().reverse().map(([x, up]) => point(x, up));
      resumeContent.style.setProperty('--zip-clip', `polygon(0 0, 100% 0, ${right.join(', ')}, ${left.join(', ')})`);

      const apexY = ZIP_ABOVE + depth;
      const height = apexY + ZIP_BELOW;
      const curveY = (x) => ZIP_ABOVE + drop(x);
      const svg = svgEl('svg', { width, height, viewBox: `0 0 ${width} ${height}`, focusable: 'false', 'aria-hidden': 'true' });
      svg.style.top = `${-apexY}px`;

      // The closed chain fades out over its last few teeth; its length changes (see setZipChainLength),
      // so the fade is placed in pixels, not as a share of the chain
      const defs = svgEl('defs', {});
      const fade = svgEl('linearGradient', { id: 'resumeZipFade', gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: 0, y2: 1 });
      fade.append(svgEl('stop', { offset: '0', 'stop-color': '#fff' }), svgEl('stop', { offset: '1', 'stop-color': '#000' }));
      const mask = svgEl('mask', { id: 'resumeZipChainMask', maskUnits: 'userSpaceOnUse', maskContentUnits: 'userSpaceOnUse', x: half - 16, y: 0, width: 32, height });
      const maskFill = svgEl('rect', { x: half - 16, y: 0, width: 32, height, fill: 'url(#resumeZipFade)' });
      mask.append(maskFill);
      defs.append(fade, mask);
      svg.append(defs);

      // Each open side, drawn from the slider out to the edge: the cloth tape with a stitch line, and the teeth
      const gap = 12; // the slider covers the middle
      const sidePath = (fromX, toX, offset) => {
        const n = 56;
        let d = '';
        for (let i = 0; i <= n; i += 1) {
          const x = fromX + ((toX - fromX) * i) / n;
          d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${(curveY(x) + offset).toFixed(2)}`;
        }
        return d;
      }
      // Each half is its own group, so fully open it can part from the other (see the CSS)
      [['is-left', half - gap, 0], ['is-right', half + gap, width]].forEach(([sideClass, fromX, toX]) => {
        const halfGroup = svgEl('g', { class: `zip-half ${sideClass}` });
        halfGroup.style.transformOrigin = `${toX}px ${ZIP_ABOVE}px`;
        svg.append(halfGroup);
        halfGroup.append(
          svgEl('path', { class: 'zip-shadow', d: sidePath(fromX, toX, 7.5), 'stroke-width': 11 }),
          svgEl('path', { class: 'zip-tape', d: sidePath(fromX, toX, 5), 'stroke-width': 9 }),
          svgEl('path', { class: 'zip-stitch', d: sidePath(fromX, toX, 8), 'stroke-width': 0.8, 'stroke-dasharray': '3 2.2' }),
          svgEl('path', { class: 'zip-teeth-edge is-side', d: sidePath(fromX, toX, 0), 'stroke-width': 7.6, 'stroke-dasharray': '5 1.4' }),
          svgEl('path', { class: 'zip-teeth is-side', d: sidePath(fromX, toX, 0), 'stroke-width': 6.4, 'stroke-dasharray': '4.4 2' })
        );
      });

      // Below the point: the closed chain, a tooth from each side in turn, locked together and fading out
      const chain = svgEl('g', { class: 'zip-chain', mask: 'url(#resumeZipChainMask)' });
      const chainShadow = svgEl('rect', { class: 'zip-shadow-fill', x: half - 10.5, y: apexY, width: 21, height: ZIP_BELOW, rx: 3 });
      const chainTape = svgEl('rect', { class: 'zip-tape-fill', x: half - 10, y: apexY - 2, width: 20, height: ZIP_BELOW });
      const chainStitch = svgEl('path', { class: 'zip-stitch', 'stroke-width': 0.8, 'stroke-dasharray': '3 2.2' });
      chain.append(chainShadow, chainTape, chainStitch);
      const chainTeeth = [];
      [['is-left', half - 2.5], ['is-right', half + 2.5]].forEach(([sideClass, x]) => {
        const edge = svgEl('path', { class: `zip-teeth-edge is-chain ${sideClass}`, 'stroke-width': 7.2, 'stroke-dasharray': '4 2.4' });
        const teeth = svgEl('path', { class: `zip-teeth is-chain ${sideClass}`, 'stroke-width': 6.6, 'stroke-dasharray': '3.4 3' });
        chainTeeth.push([edge, x], [teeth, x]);
        chain.append(edge, teeth);
      });
      svg.append(chain);
      zipChainParts = { tape: chainTape, shadow: chainShadow, stitch: chainStitch, teeth: chainTeeth, fade, mask, maskFill, half, apexY };
      zipChainDrawn = -1;

      // The slider at the point, with its pull tab hanging over the closed chain
      const slider = svgEl('g', { class: 'zip-slider-group' });
      const pull = svgEl('g', { class: 'zip-pull' });
      pull.append(
        svgEl('rect', { class: 'zip-slider', x: -3, y: 6, width: 6, height: 6, rx: 1.5 }),
        svgEl('rect', { class: 'zip-slider', x: -5.5, y: 11, width: 11, height: 24, rx: 4.5 }),
        svgEl('rect', { class: 'zip-slider-hole', x: -2, y: 22, width: 4, height: 8, rx: 2 })
      );
      slider.append(
        pull,
        svgEl('path', { class: 'zip-slider', d: 'M-12 -8H12Q13.5 -8 13 -6.4L9.2 8Q8.4 11 5.4 11H-5.4Q-8.4 11 -9.2 8L-13 -6.4Q-13.5 -8 -12 -8Z' }),
        svgEl('rect', { class: 'zip-slider-shine', x: -8, y: -5.5, width: 16, height: 2, rx: 1 })
      );
      const sliderAt = svgEl('g', { class: 'zip-slider-at' });
      sliderAt.append(slider);
      svg.append(sliderAt);

      /*
       * Fully open: the teeth are gone (they run out to the sides and fade, see the CSS); the zipper drops to
       * hang just below the resume, and the slider stays, parked in the middle (in line with the button
       * below), to be grabbed to zip the resume closed again.
       */
      const openDrop = depth + 6;
      const parkX = half;
      const parkY = ZIP_ABOVE + 4;
      resumeZip.style.setProperty('--zip-open-drop', `${openDrop}px`);
      resumeZip.style.setProperty('--zip-slider-x', `${half}px`);
      resumeZip.style.setProperty('--zip-slider-y', `${apexY}px`);
      resumeZip.style.setProperty('--zip-park-x', `${parkX}px`);
      resumeZip.style.setProperty('--zip-park-y', `${parkY}px`);
      // the handle follows the slider: in the zipper's own box, whose top is the point of the cut
      resumeZip.style.setProperty('--zip-handle-open-x', `${parkX}px`);
      resumeZip.style.setProperty('--zip-handle-open-y', `${parkY - apexY + openDrop}px`);

      if (resumeZipSvg) resumeZipSvg.remove();
      resumeZipSvg = svg;
      resumeZip.append(svg);
      drawZipChain(zipChainShown);
    }

    /*
     * The teeth run with the cloth: opening, the closed chain runs up into the slider and the freed teeth
     * run out along both sides; closing, the other way. The motion is timed in pixels per second (not per
     * frame), so it looks the same on 60, 90 and 120 Hz screens, and it is kept well under half a tooth per
     * frame, so the teeth never seem to strobe or run backwards. Teeth all look alike, so when the cut moves
     * faster than that (a quick pull, the button), whole teeth are skipped and the teeth stop soon after the
     * cut does, instead of running on.
     */
    const ZIP_TEETH_SPEED = 120;   // px per second at most
    const ZIP_TEETH_EASE = 0.09;   // seconds to close most of the gap
    const ZIP_TEETH_LEAD = 20;     // px the teeth may lag behind before whole teeth are skipped
    let zipPhase = 0;
    let zipPhaseShown = 0;
    let zipFlowFrame = null;
    let zipFlowTime = 0;

    const flowZipTeeth = (now) => {
      zipFlowFrame = null;
      const dt = Math.min(Math.max((now - zipFlowTime) / 1000, 0), 0.05) || (1 / 60);
      zipFlowTime = now;
      let diff = zipPhase - zipPhaseShown;
      if (Math.abs(diff) > ZIP_TEETH_LEAD) {
        zipPhaseShown += Math.round((diff - (Math.sign(diff) * ZIP_TEETH_LEAD)) / ZIP_PERIOD) * ZIP_PERIOD;
        diff = zipPhase - zipPhaseShown;
      }
      const step = diff * (1 - Math.exp(-dt / ZIP_TEETH_EASE));
      zipPhaseShown += Math.sign(step) * Math.min(Math.abs(step), ZIP_TEETH_SPEED * dt);
      if (Math.abs(zipPhaseShown) > ZIP_PERIOD * 1000) {
        const wrap = Math.trunc(zipPhaseShown / ZIP_PERIOD) * ZIP_PERIOD;
        zipPhaseShown -= wrap;
        zipPhase -= wrap;
      }
      if (Math.abs(zipPhase - zipPhaseShown) <= 0.25) zipPhaseShown = zipPhase;
      resumeZip.style.setProperty('--zip-phase', zipPhaseShown.toFixed(2));
      if (zipPhaseShown !== zipPhase) {
        zipFlowFrame = requestAnimationFrame(flowZipTeeth);
      }
    }

    const moveZipTeeth = (distance) => {
      if (!distance || resumeReducedMotion.matches) return;
      zipPhase += distance;
      if (!zipFlowFrame) {
        zipFlowTime = performance.now();
        zipFlowFrame = requestAnimationFrame(flowZipTeeth);
      }
    }

    const applyResumeProgress = (progress, shouldRefresh = false, moveTeeth = true) => {
      resumeProgress = clampResumeProgress(progress);

      const collapsedHeight = resumeCollapsedHeight();
      const expandedHeight = resumeExpandedHeight();
      const currentHeight = collapsedHeight + ((expandedHeight - collapsedHeight) * resumeProgress);
      const hiddenBelow = Math.max(expandedHeight - currentHeight, 0);
      const isOpen = resumeProgress >= 0.999;
      // Nothing left to reveal (a short resume, or a wide screen): no zipper, no button, just the resume
      const fits = expandedHeight <= collapsedHeight + 24;
      if (resumeContent.classList.contains('resume-fits') !== fits) {
        resumeContent.classList.toggle('resume-fits', fits);
        resumeHandle.tabIndex = fits ? -1 : 0;
        resumeHandle.setAttribute('aria-hidden', fits ? 'true' : 'false');
      }

      if (moveTeeth && resumeDrawnHeight) {
        moveZipTeeth(currentHeight - resumeDrawnHeight);
      }
      resumeDrawnHeight = currentHeight;

      resumeContent.style.setProperty('--resume-expanded-height', `${expandedHeight}px`);
      resumeContent.style.setProperty('--resume-current-height', `${currentHeight}px`);
      resumeContent.style.setProperty('--resume-fade-opacity', isOpen ? '0' : '1');
      resumeContent.style.setProperty('--resume-drag-layout-height', `${expandedHeight}px`);
      resumeContent.style.setProperty('--resume-drag-clip-bottom', `${hiddenBelow}px`);
      resumeZip.style.setProperty('--zip-shift', `${hiddenBelow}px`);
      if (resumeActionWrap) resumeActionWrap.style.setProperty('--zip-shift', `${hiddenBelow}px`);
      // While held, the chain runs on down, but never further than the bottom of the screen: drawn longer it
      // would only be off screen, and a chain thousands of pixels tall (with its shadow and fade) is heavy
      // enough to make phones stutter, or even reload the page
      setZipChainLength(isDraggingResume ? Math.min(hiddenBelow, window.innerHeight) + ZIP_BELOW : ZIP_BELOW);

      resumeContent.classList.toggle('resume-collapsed', resumeProgress <= 0.001);
      resumeContent.classList.toggle('resume-expanded', isOpen);
      resumeHandle.setAttribute('aria-valuenow', Math.round(resumeProgress * 100));
      resumeHandle.setAttribute('aria-valuetext', isOpen ? 'Full resume visible' : `${Math.round(resumeProgress * 100)} percent of resume visible`);

      if (resumeAction) {
        resumeAction.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }

      if (resumeActionText) {
        resumeActionText.textContent = isOpen ? 'Show resume preview' : 'See full resume';
      }

      if (shouldRefresh) {
        refreshResumeAos();
      }
    }

    /*
     * Opening or closing by itself (the button, the keys, a flick, letting go near an end). Done the way a
     * drag is: the resume is laid out at full length once, and only the cut (a clip), the zipper and the
     * button move, frame by frame. Animating the height instead would change the section's size on every
     * frame, and the browser would then redraw its whole background each time: the stutter on some screens.
     */
    let resumeAnim = null;

    const enterResumeMotion = () => {
      resumeHeightsCache = { collapsed: resumeCollapsedHeight(), expanded: resumeExpandedHeight() };
      resumeHeightsCache.page = 0; // the page's height: measured on first use, with the full-length layout in place
      resumeContent.classList.add('resume-dragging');
      disableResumeScrollAnchoring();
    }

    const stopResumeAnimation = () => {
      if (!resumeAnim) return;
      cancelAnimationFrame(resumeAnim.frame);
      resumeAnim = null;
      restoreResumeScrollAnchoring();
      resumeContent.classList.remove('resume-dragging');
      resumeHeightsCache = null;
    }

    const leaveResumeMotion = () => {
      resumeHeightsCache = null;
      resumeContent.classList.add('resume-settling');
      resumeContent.classList.remove('resume-dragging');
      void resumeContent.offsetHeight;
      restoreResumeScrollAnchoring();
      requestAnimationFrame(() => resumeContent.classList.remove('resume-settling'));
    }

    const animateResumeProgress = (value, followY = null) => {
      const target = clampResumeProgress(value);
      if (isDraggingResume) return;
      if (resumeReducedMotion.matches) {
        stopResumeAnimation();
        applyResumeProgress(target, true);
        settleResumeCoach();
        return;
      }
      if (resumeAnim) cancelAnimationFrame(resumeAnim.frame);
      else enterResumeMotion();
      const hiddenTotal = Math.max(resumeHeightsCache.expanded - resumeHeightsCache.collapsed, 1);
      const distance = Math.abs(target - resumeProgress) * hiddenTotal;
      const anim = {
        from: resumeProgress,
        to: target,
        start: null, // set on the first frame, after the switch to the full-length layout has been drawn
        duration: Math.min(Math.max(380 + (distance * 0.12), 450), 900),
        frame: 0,
        // closing with the zipper in view: the page scrolls with it, so it stays where it is on screen
        followY,
        contentTop: resumeContent.getBoundingClientRect().top + window.scrollY
      };
      resumeAnim = anim;
      const step = (now) => {
        if (resumeAnim !== anim) return;
        if (anim.start === null) anim.start = now;
        const t = Math.min((now - anim.start) / anim.duration, 1);
        const eased = 1 - Math.pow(1 - t, 4);
        applyResumeProgress(anim.from + ((anim.to - anim.from) * eased));
        if (anim.followY !== null) {
          const { collapsed, expanded } = resumeHeightsCache;
          const cut = anim.contentTop + collapsed + ((expanded - collapsed) * resumeProgress);
          const scrollTarget = clampPageScroll(cut - anim.followY);
          if (Math.abs(scrollTarget - window.scrollY) >= 0.5) window.scrollTo(0, scrollTarget);
        }
        if (t < 1) {
          anim.frame = requestAnimationFrame(step);
          return;
        }
        resumeAnim = null;
        applyResumeProgress(anim.to, false);
        leaveResumeMotion();
        refreshResumeAos();
        settleResumeCoach();
      };
      anim.frame = requestAnimationFrame(step);
    }

    const collapseResumeWithScroll = () => {
      const zipY = zipPointY();
      if (!resumeReducedMotion.matches && zipY > 0 && zipY < window.innerHeight) {
        animateResumeProgress(0, zipY);
        return;
      }
      animateResumeProgress(0);

      if (resumeSection && window.scrollY > resumeSection.offsetTop) {
        scrollto('#resume');
      }
    }

    // A little swing of the pull tab (and a nudge of the teeth): "this can be pulled"
    let resumeHintTimer = null;
    const hintResumeZip = () => {
      if (resumeReducedMotion.matches) return;
      resumeZip.classList.remove('is-hinting');
      void resumeZip.offsetWidth;
      resumeZip.classList.add('is-hinting');
      moveZipTeeth(ZIP_PERIOD * 2);
      clearTimeout(resumeHintTimer);
      resumeHintTimer = setTimeout(() => {
        moveZipTeeth(-ZIP_PERIOD * 2);
        resumeZip.classList.remove('is-hinting');
      }, 900);
    }

    /*
     * The coach mark: a ghost fingertip on the pull tab and a small label by it. Closed, it draws the tab
     * down ("Pull down to unzip"); open, part way or fully (the slider then parked below the resume), it
     * pushes it up ("Pull up to zip back"). It shows when the zipper comes into view, as soon as the zipper
     * comes to rest after a pull or an animation (if the slider is on screen), and again after the window
     * changes size; it goes at the first touch, when the zipper leaves the view, or after a few seconds. Once the
     * zipper has been pulled that way on this visit it stops coming back for that way; a tap that doesn't
     * pull brings it back, as does reaching the slider with the keyboard (then it names the key).
     */
    const resumeCoach = resumeZip.querySelector('.resume-zip-hint');
    const resumeCoachText = resumeCoach ? resumeCoach.querySelector('.zip-hint-text') : null;
    const resumeCoachIcon = resumeCoach ? resumeCoach.querySelector('.zip-hint-arrow i') : null;
    try { localStorage.removeItem('resumeZipUsed'); } catch (error) { /* storage blocked */ } // an older version kept it for good
    const resumeZipUsed = { down: false, up: false };
    const resumeCoachShows = { down: 0, up: 0 };
    const RESUME_COACH_MAX = 4;      // times per visit it comes back on its own, each way
    let resumeCoachTimer = null;
    let resumeSettleTimer = null;

    const hideResumeCoach = () => {
      clearTimeout(resumeCoachTimer);
      clearTimeout(resumeSettleTimer);
      resumeZip.classList.remove('is-coaching', 'is-coaching-up');
    }

    // which way to show: down while closed, up (zip back) once it is open at all
    const resumeCoachWay = () => (resumeProgress <= 0.001 ? 'down' : 'up');

    // how: 'view' (came into view), 'settle' (came to rest), 'resize', 'tap' or 'keyboard'
    const showResumeCoach = (how = 'view') => {
      const way = resumeCoachWay();
      if (!resumeCoach || isDraggingResume || resumeAnim || resumeContent.classList.contains('resume-fits')) return false;
      if (how === 'view' || how === 'settle' || how === 'resize') {
        if (resumeZipUsed[way] || resumeCoachShows[way] >= RESUME_COACH_MAX) return false;
        if (how !== 'resize') resumeCoachShows[way] += 1;
      }
      const touch = window.matchMedia('(hover: none)').matches;
      const up = way === 'up';
      resumeCoachText.textContent = how === 'keyboard'
        ? (up ? 'Press \u2191 to zip back' : 'Press \u2193 to unzip')
        : `${touch ? 'Pull' : 'Drag'} ${up ? 'up to zip back' : 'down to unzip'}`;
      if (resumeCoachIcon) resumeCoachIcon.className = up ? 'bi bi-arrow-up' : 'bi bi-arrow-down';
      resumeZip.classList.remove('is-coaching', 'is-coaching-up');
      void resumeZip.offsetWidth; // start the fingertip over
      resumeZip.classList.add('is-coaching');
      resumeZip.classList.toggle('is-coaching-up', up);
      clearTimeout(resumeCoachTimer);
      resumeCoachTimer = setTimeout(hideResumeCoach, how === 'view' || how === 'settle' ? 7000 : 5000);
      return true;
    }

    // The zipper has come to rest (let go, or done animating): with the slider on screen, show the way back
    // straight away; it does not wait for the slider to scroll into view, which it may already be in
    const settleResumeCoach = () => {
      clearTimeout(resumeSettleTimer);
      resumeSettleTimer = setTimeout(() => {
        const box = resumeHandle.getBoundingClientRect();
        if (box.bottom > 0 && box.top < window.innerHeight - 40) showResumeCoach('settle');
      }, 180);
    }

    const markResumeZipUsed = (way) => {
      hideResumeCoach();
      if (way) resumeZipUsed[way] = true;
    }

    /*
     * Dragging the slider. How far the resume opens for a given pull depends on how fast the pointer moves,
     * like a touchpad pointer: moved slowly it follows closely (a small move is a small change, easy to
     * control), pulled quickly each pixel opens more, so a short quick pull still goes a long way on a long
     * resume. Let go while pulling quickly and it carries on to fully open (or closed), with the usual
     * animation, so there is never a need to drag the whole length.
     * Pull and hold: once pulled a short way past where the pull began, holding still keeps it going that way,
     * faster the further it is pulled (like a joystick). Moving back the other way stops it at once; pulled
     * on past a short way the other way, it keeps going that way instead. Held at the edge of the screen it
     * goes at full speed. The point of the cut stays in a steady place on screen (it starts where it was
     * grabbed and eases to the middle), the page scrolling under it.
     * Pointer moves only record where the pointer is; the work happens once per frame, and what is drawn
     * eases toward where the pointer says, so uneven input (touchpads send moves in bursts) still looks smooth.
     */
    const RESUME_EDGE_ZONE = () => Math.min(Math.max(window.innerHeight * 0.08, 36), 72);
    const RESUME_GAIN_SLOW = 2;          // resume px opened per pointer px, moving slowly
    const RESUME_GAIN_FAST = 7;          // ... and moving quickly
    const RESUME_GAIN_SPEED = 1200;      // pointer px per second at which a pull counts as quick
    const RESUME_MIN_PULL = 150;         // a short resume still needs at least this long a pull to open fully
    const RESUME_HOLD_SPEED = 1400;      // resume px per second at full hold (pulled far, or at an edge) ...
    const RESUME_HOLD_TIME = 1.8;        // ... or faster on a long resume, so the whole of it takes no longer than this
    const RESUME_HOLD_RAMP = 0.25;       // seconds for that to build up once a hold begins, so it never lurches
    const RESUME_HOLD_START = () => Math.min(Math.max(window.innerHeight * 0.04, 22), 36); // pull this far to start
    const RESUME_HOLD_RANGE = () => Math.min(Math.max(window.innerHeight * 0.14, 70), 130); // ... and this much more for full speed
    const RESUME_TURN = 6;               // px the pointer must come back before it counts as turned around
    const RESUME_FLING = 650;            // pointer px per second at release that carries on to open / closed
    const RESUME_SMOOTH = 0.045;         // seconds for what is drawn to catch up with the pointer (most of the way)
    const RESUME_SNAP_PX = 40;           // let go this close (in px of resume) to open or closed and it finishes the job
    let resumeStartProgress = 0;
    let resumeTargetProgress = 0;        // where the pointer says the zipper should be; what is drawn eases to it
    let resumeEdgeOffset = 0;            // where the point was when grabbed, relative to the middle of the screen
    let resumeSettle = 1;                // 1 = still where it was grabbed, 0 = settled in the middle (and stays)
    let resumeLastY = 0;                 // pointer position the progress was last worked out for
    let resumeDirection = 0;             // last way the pointer went: 1 down, -1 up
    let resumeVelocity = 0;              // pointer speed, px per second (smoothed), down positive
    let resumeLastMoveTime = 0;
    let resumeDragFrame = null;
    let resumeDragTime = 0;
    let resumeEdgeHeld = 0;              // seconds the hold has been going so far
    let resumeTurnY = 0;                 // where the current pull began (grabbed, or where the pointer turned around)
    let resumeExtremeY = 0;              // furthest the pointer has gone in the current pull

    const zipPointY = () => resumeZip.getBoundingClientRect().top;

    const stepResumeDrag = (now, final = false) => {
      resumeDragFrame = null;
      if (!isDraggingResume) return;
      const dt = Math.min(Math.max((now - resumeDragTime) / 1000, 0), 0.05);
      resumeDragTime = now;

      const collapsedHeight = resumeCollapsedHeight();
      const expandedHeight = resumeExpandedHeight();
      const hiddenTotal = expandedHeight - collapsedHeight;
      if (hiddenTotal <= 0) return;

      const zone = RESUME_EDGE_ZONE();
      const y = resumePointerY;
      const dy = y - resumeLastY;
      resumeLastY = y;
      // which way the current pull goes, and where it began: turning around (by more than a jitter) starts a new one
      if (resumeDirection === 0) {
        if (Math.abs(y - resumeTurnY) >= 1) { resumeDirection = Math.sign(y - resumeTurnY); resumeExtremeY = y; }
      } else if ((y - resumeExtremeY) * resumeDirection > 0) {
        resumeExtremeY = y;
      } else if ((resumeExtremeY - y) * resumeDirection >= RESUME_TURN) {
        resumeTurnY = resumeExtremeY;
        resumeDirection = -resumeDirection;
        resumeExtremeY = y;
        resumeEdgeHeld = 0;
      }

      // quick pulls open more per pixel than slow ones (eased, so the change between the two is gradual)
      const quick = Math.min(Math.abs(resumeVelocity) / RESUME_GAIN_SPEED, 1);
      const gain = RESUME_GAIN_SLOW + ((RESUME_GAIN_FAST - RESUME_GAIN_SLOW) * quick * quick * (3 - (2 * quick)));
      const perPixel = Math.min(gain, Math.max(hiddenTotal / RESUME_MIN_PULL, 0.5)) / hiddenTotal;
      let target = resumeTargetProgress + (dy * perPixel);

      // Pull and hold: past a short pull it keeps going that way, faster the further pulled (full at an edge)
      const pulled = (y - resumeTurnY) * resumeDirection;
      const reach = Math.min(Math.max((pulled - RESUME_HOLD_START()) / RESUME_HOLD_RANGE(), 0), 1);
      const atEdge = resumeDirection > 0 ? y >= window.innerHeight - zone : y <= zone;
      // past the start it goes at once at a quarter of full speed, so it is plain that it has caught
      const past = pulled > RESUME_HOLD_START();
      let hold = resumeDirection === 0 ? 0 : (atEdge && pulled > 0 ? 1 : (past ? 0.25 + (0.75 * reach * (2 - reach)) : 0));
      const holdEnd = resumeDirection > 0 ? 1 : 0;
      if (hold > 0 && resumeTargetProgress !== holdEnd) resumeEdgeHeld += Math.max(dt, 0.001);
      else resumeEdgeHeld = 0;
      const holdSpeed = Math.max(RESUME_HOLD_SPEED, hiddenTotal / RESUME_HOLD_TIME);
      hold *= Math.min(resumeEdgeHeld / RESUME_HOLD_RAMP, 1);
      target += (resumeDirection * holdSpeed * hold * dt) / hiddenTotal;
      resumeTargetProgress = clampResumeProgress(target);

      // What is drawn eases toward the target: smooth however bursty the input
      let progress = final
        ? resumeTargetProgress
        : resumeProgress + ((resumeTargetProgress - resumeProgress) * (1 - Math.exp(-dt / RESUME_SMOOTH)));
      if (Math.abs(resumeTargetProgress - progress) * hiddenTotal < 0.5) progress = resumeTargetProgress;
      if (progress > 0.9995) progress = 1;
      if (progress < 0.0005) progress = 0;
      applyResumeProgress(progress);

      const currentHeight = collapsedHeight + (hiddenTotal * resumeProgress);
      resumeSettle = Math.min(resumeSettle, Math.max(0, 1 - (Math.abs(resumeProgress - resumeStartProgress) / 0.15)));
      const targetY = (window.innerHeight * 0.5) + (resumeEdgeOffset * resumeSettle);
      const scrollTarget = clampPageScroll(resumeContentTop + currentHeight - targetY);
      if (Math.abs(scrollTarget - window.scrollY) >= 0.5) window.scrollTo(0, scrollTarget);

      const catchingUp = resumeProgress !== resumeTargetProgress;
      const holding = resumeEdgeHeld > 0;
      if (!final && (catchingUp || holding)) scheduleResumeDrag();
    }

    const scheduleResumeDrag = () => {
      if (!resumeDragFrame) resumeDragFrame = requestAnimationFrame(stepResumeDrag);
    }

    resumeHandle.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (isDraggingResume) return;

      event.preventDefault();
      hideResumeCoach();
      stopResumeAnimation();
      isDraggingResume = true;
      didDragResume = false;
      resumeGrabY = event.clientY;
      resumePointerY = event.clientY;
      resumeLastY = event.clientY;
      resumeDirection = 0;
      resumeEdgeHeld = 0;
      resumeTurnY = event.clientY;
      resumeExtremeY = event.clientY;
      resumeVelocity = 0;
      resumeLastMoveTime = event.timeStamp;
      resumeStartProgress = resumeProgress;
      resumeTargetProgress = resumeProgress;
      resumeEdgeOffset = zipPointY() - (window.innerHeight * 0.5);
      resumeSettle = 1;
      resumeContentTop = resumeContent.getBoundingClientRect().top + window.scrollY;
      resumeHeightsCache = { collapsed: resumeCollapsedHeight(), expanded: resumeExpandedHeight() };
      resumeHeightsCache.page = 0; // the page's height: measured on first use, with the full-length layout in place
      resumeDragTime = performance.now();
      try { resumeHandle.setPointerCapture(event.pointerId); } catch (error) { /* pointer already gone */ }
      resumeZip.classList.add('is-grabbed');
      resumeContent.classList.add('resume-dragging');
      document.body.classList.add('resume-zipper-dragging');
      applyResumeProgress(resumeProgress, false, false);
      if (window.getSelection) {
        window.getSelection().removeAllRanges();
      }
      disableResumeScrollAnchoring();
    });

    resumeHandle.addEventListener('pointermove', (event) => {
      if (!isDraggingResume) return;

      event.preventDefault();
      const moveDt = (event.timeStamp - resumeLastMoveTime) / 1000;
      if (moveDt > 0.001) {
        const speed = (event.clientY - resumePointerY) / moveDt;
        resumeVelocity += (speed - resumeVelocity) * (1 - Math.exp(-moveDt / 0.06));
      }
      resumeLastMoveTime = event.timeStamp;
      resumePointerY = event.clientY;
      if (!didDragResume && Math.abs(event.clientY - resumeGrabY) > 3) {
        didDragResume = true;
        resumeLastY = resumeGrabY;
        markResumeZipUsed(resumeStartProgress >= 0.999 ? 'up' : 'down');
      }

      if (didDragResume) {
        scheduleResumeDrag();
      }
    });

    const finishResumeDrag = (event) => {
      if (!isDraggingResume) return;

      if (didDragResume) {
        // take in the last bit of movement before letting go, and land where the pointer said
        if (resumeDragFrame) cancelAnimationFrame(resumeDragFrame);
        stepResumeDrag(performance.now(), true);
      }
      // still moving quickly when let go (not stopped first): it carries on that way
      const releaseVelocity = (event.timeStamp - resumeLastMoveTime) < 90 ? resumeVelocity : 0;
      isDraggingResume = false;
      if (resumeDragFrame) {
        cancelAnimationFrame(resumeDragFrame);
        resumeDragFrame = null;
      }
      resumeHeightsCache = null;
      if (resumeHandle.hasPointerCapture(event.pointerId)) {
        resumeHandle.releasePointerCapture(event.pointerId);
      }

      // The cut is already where it should stay: settle the layout to it without the height animation
      resumeContent.classList.add('resume-settling');
      resumeContent.classList.remove('resume-dragging');
      setZipChainLength(ZIP_BELOW);
      resumeZip.classList.remove('is-grabbed');
      document.body.classList.remove('resume-zipper-dragging');
      void resumeContent.offsetHeight;
      restoreResumeScrollAnchoring();
      requestAnimationFrame(() => {
        resumeContent.classList.remove('resume-settling');
        // Flung, or let go almost open (or almost closed): finish it, with the usual animation
        if (didDragResume && resumeProgress > 0 && resumeProgress < 1) {
          const hiddenTotal = Math.max(resumeExpandedHeight() - resumeCollapsedHeight(), 1);
          const snap = RESUME_SNAP_PX / hiddenTotal;
          if (releaseVelocity > RESUME_FLING || resumeProgress >= 1 - snap) animateResumeProgress(1);
          else if (releaseVelocity < -RESUME_FLING) collapseResumeWithScroll();
          else if (resumeProgress <= snap) animateResumeProgress(0);
        }
        // left where it was let go (no animation to finish it): it has come to rest now
        if (didDragResume && !resumeAnim) settleResumeCoach();
      });

      if (!didDragResume && event.type === 'pointerup') {
        if (!showResumeCoach('tap')) hintResumeZip(); // tapped, not pulled: show how
      }
      refreshResumeAos();
    }

    resumeHandle.addEventListener('pointerup', finishResumeDrag);
    resumeHandle.addEventListener('pointercancel', finishResumeDrag);
    resumeHandle.addEventListener('lostpointercapture', finishResumeDrag);
    resumeHandle.addEventListener('dragstart', (event) => event.preventDefault());
    // Touch: older iOS Safari can still start a scroll or pull-to-refresh from a touch-action: none element
    const blockTouchGesture = (event) => { if (event.cancelable) event.preventDefault(); };
    resumeHandle.addEventListener('touchstart', blockTouchGesture, { passive: false });
    resumeHandle.addEventListener('touchmove', blockTouchGesture, { passive: false });


    if (resumeAction) {
      resumeAction.addEventListener('click', () => {
        hideResumeCoach();
        if (resumeProgress >= 0.999) {
          collapseResumeWithScroll();
        } else {
          animateResumeProgress(1);
        }
      });
    }

    // Keyboard: the slider is a real slider (arrows / Page keys step, Home closes, End opens, Enter toggles)
    const keepResumeZipInView = () => {
      setTimeout(() => {
        const y = zipPointY();
        if (y < 80 || y > window.innerHeight - 120) {
          resumeHandle.scrollIntoView({ block: 'center', behavior: resumeReducedMotion.matches ? 'auto' : 'smooth' });
        }
      }, 820);
    }

    // reached with the keyboard: say which keys work
    resumeHandle.addEventListener('focus', () => {
      let keyboard = true;
      try { keyboard = resumeHandle.matches(':focus-visible'); } catch (error) { /* older browser */ }
      if (keyboard) showResumeCoach('keyboard');
    });
    resumeHandle.addEventListener('blur', hideResumeCoach);

    resumeHandle.addEventListener('keydown', (event) => {
      const steps = { ArrowDown: 0.1, ArrowRight: 0.1, PageDown: 0.25, ArrowUp: -0.1, ArrowLeft: -0.1, PageUp: -0.25 };

      if (event.key in steps) {
        event.preventDefault();
        markResumeZipUsed(steps[event.key] > 0 ? 'down' : 'up');
        animateResumeProgress((resumeAnim ? resumeAnim.to : resumeProgress) + steps[event.key]);
        keepResumeZipInView();
      } else if (event.key === 'Home' || ((event.key === 'Enter' || event.key === ' ') && resumeProgress >= 0.999)) {
        event.preventDefault();
        markResumeZipUsed('up');
        collapseResumeWithScroll();
      } else if (event.key === 'End' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        markResumeZipUsed('down');
        animateResumeProgress(1);
        keepResumeZipInView();
      }
    });

    // Swing the pull tab once when the resume first comes into view, so it reads as something to pull; until
    // the zipper has been used, the coach mark shows too (each time it comes into view, a few times at most)
    if ('IntersectionObserver' in window) {
      let zipSwung = false;
      let zipCoachDelay = null;
      let zipInView = false;
      let zipResizeTimer = null;
      const zipHintObserver = new IntersectionObserver((entries) => {
        const inView = entries.some((entry) => entry.isIntersecting);
        zipInView = inView;
        clearTimeout(zipCoachDelay);
        if (!inView) {
          hideResumeCoach();
          return;
        }
        zipCoachDelay = setTimeout(() => {
          // the coach mark tugs the tab itself; without it, the tab swings once
          if (!showResumeCoach('view') && !zipSwung) hintResumeZip();
          zipSwung = true;
        }, 200);
      }, { threshold: 0.9, rootMargin: '0px 0px -8% 0px' });
      zipHintObserver.observe(resumeHandle);

      // A new window size (a phone turned, a window resized) is a new look at the page: show it again there
      let zipCoachWidth = window.innerWidth;
      window.addEventListener('resize', () => {
        if (window.innerWidth === zipCoachWidth) return; // a phone's toolbar sliding, not a new size
        zipCoachWidth = window.innerWidth;
        hideResumeCoach();
        clearTimeout(zipResizeTimer);
        zipResizeTimer = setTimeout(() => { if (zipInView) showResumeCoach('resize'); }, 450);
      });
    }

    // Phone browsers resize the window as their toolbars slide in and out while scrolling (and dragging):
    // only a change of width needs the columns rebuilt
    let resumeLayoutWidth = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth !== resumeLayoutWidth) {
        resumeLayoutWidth = window.innerWidth;
        if (!isDraggingResume) balanceResumeSections();
      }
      updateResumeZipShape();
      if (!isDraggingResume) applyResumeProgress(resumeProgress, false, false);
    });

    window.addEventListener('load', () => {
      balanceResumeSections();
      updateResumeZipShape();
      applyResumeProgress(resumeProgress, false, false);
    });

    buildResumeSectionGroups();
    balanceResumeSections();
    updateResumeZipShape();
    applyResumeProgress(0, false, false);
  }

  /**
   * Hero type effect
   */
  const typed = select('.typed')
  if (typed) {
    let typed_strings = typed.getAttribute('data-typed-items')
    typed_strings = typed_strings.split(',')
    const startTyped = () => new Typed('.typed', {
      strings: typed_strings,
      loop: true,
      typeSpeed: 100,
      backSpeed: 50,
      backDelay: 2000
    });
    // Start typing once the hero can be seen: after loading, and after the welcome tour of the themes
    // if one plays (the hero's words wait for it, see the theme script in index.html)
    const typeWhenShown = () => {
      if (document.body.classList.contains('tour-hold')) document.addEventListener('themetour:end', startTyped, { once: true });
      else startTyped();
    };
    if (document.readyState === 'complete') typeWhenShown();
    else window.addEventListener('load', typeWhenShown, { once: true });
  }

  /**
   * Skills animation
   */
  let skillsContent = select('.skills-content');
  if (skillsContent) {
    const fillSkillBars = () => {
      select('.progress .progress-bar', true).forEach((el) => {
        el.style.width = el.getAttribute('aria-valuenow') + '%'
      });
    }

    // Uses the section's live position, so collapsing the resume or the
    // portfolio grid above it cannot leave the trigger at a stale offset.
    if ('IntersectionObserver' in window) {
      const skillsObserver = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
          fillSkillBars();
          skillsObserver.disconnect();
        }
      }, {
        rootMargin: '0px 0px -20% 0px'
      });
      skillsObserver.observe(skillsContent);
    } else {
      fillSkillBars();
    }
  }

  /**
   * Porfolio isotope and filter
   */
  /*
   * Projects come in batches: a few to start, then a batch more per press of the button, so even a long
   * category grows a step at a time. Each filter shows how many projects it has. Once well into a long list,
   * a floating "Show fewer" pill collapses it and goes back to the top of the section.
   * Projects are shown newest first (by the latest year on each card), keeping the page's order for ties.
   */
  window.addEventListener('load', () => {
    let portfolioContainer = select('.portfolio-container');
    if (portfolioContainer) {
      const portfolioYear = (item) => {
        const years = ((item.querySelector('.portfolio-year') || {}).textContent || '').match(/\b(19|20)\d{2}\b/g);
        return years ? Math.max(...years.map(Number)) : 0;
      }

      let portfolioIsotope = new Isotope(portfolioContainer, {
        itemSelector: '.portfolio-item',
        layoutMode: 'fitRows',
        getSortData: { year: portfolioYear },
        sortBy: ['year', 'original-order'],
        sortAscending: { year: false, 'original-order': true }
      });

      let portfolioFilters = select('#portfolio-flters li', true);
      let portfolioItems = select('.portfolio-item', true);
      let portfolioMoreButton = select('#portfolio-more');
      let portfolioMoreText = select('.portfolio-more-text');
      const portfolioSection = select('#portfolio');
      const portfolioPreviewLimit = 3;   // shown to begin with
      const portfolioBatch = 6;          // added per press (two rows on a laptop)
      const portfolioPillAfter = portfolioPreviewLimit + (portfolioBatch * 2); // the pill appears past this many
      let portfolioShown = portfolioPreviewLimit;
      let activePortfolioFilter = '*';
      const portfolioReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

      // "Showing 9 of 17 projects" with a progress line, and a "Show fewer" beside "See more" once opened
      const portfolioProgress = select('.portfolio-progress');
      const portfolioProgressFill = select('.portfolio-progress-fill');
      const portfolioProgressText = select('.portfolio-progress-text');
      const portfolioLessButton = select('#portfolio-less');

      // the floating pill lives on body: a fixed element inside an animated (transformed) parent would scroll away
      const portfolioPill = document.createElement('button');
      portfolioPill.type = 'button';
      portfolioPill.className = 'portfolio-collapse-pill';
      portfolioPill.setAttribute('aria-label', 'Show fewer projects and go back to the top of Portfolio');
      portfolioPill.innerHTML = '<i class="bi bi-arrow-up" aria-hidden="true"></i><span>Show fewer</span>';
      portfolioPill.tabIndex = -1;
      document.body.appendChild(portfolioPill);

      const matchesPortfolioFilter = (item, filter) => {
        return filter === '*' || item.matches(filter);
      }

      const matchingPortfolioItems = () => {
        return portfolioItems.filter((item) => matchesPortfolioFilter(item, activePortfolioFilter));
      }

      // a count on each filter
      portfolioFilters.forEach((filterItem) => {
        const count = portfolioItems.filter((item) => matchesPortfolioFilter(item, filterItem.getAttribute('data-filter'))).length;
        const badge = document.createElement('span');
        badge.className = 'filter-count';
        badge.textContent = count;
        badge.setAttribute('aria-label', `(${count} project${count === 1 ? '' : 's'})`);
        filterItem.appendChild(badge);
      });

      const updatePortfolioMoreButton = () => {
        const total = matchingPortfolioItems().length;
        const shown = Math.min(portfolioShown, total);
        const left = total - shown;
        const expanded = shown > portfolioPreviewLimit;

        const hasMore = total > portfolioPreviewLimit;
        if (portfolioProgress) {
          portfolioProgress.hidden = !hasMore;
          portfolioProgressFill.style.width = `${total ? (shown / total) * 100 : 0}%`;
          portfolioProgressText.textContent = `Showing ${shown} of ${total} projects`;
        }
        if (portfolioLessButton) portfolioLessButton.hidden = !(expanded && left > 0);

        if (portfolioMoreButton && portfolioMoreText) {
          portfolioMoreButton.classList.toggle('d-none', !hasMore);
          portfolioMoreButton.setAttribute('aria-expanded', expanded ? 'true' : 'false');
          portfolioMoreButton.classList.toggle('is-collapse', left === 0);
          if (left === 0) {
            portfolioMoreText.textContent = 'Show fewer projects';
          } else {
            const next = Math.min(portfolioBatch, left);
            portfolioMoreText.textContent = next === left
              ? `See ${left} more project${left === 1 ? '' : 's'}`
              : `See ${next} more · ${left} left`;
          }

          let icon = portfolioMoreButton.querySelector('i');
          if (icon) {
            icon.classList.toggle('bi-chevron-down', left > 0);
            icon.classList.toggle('bi-chevron-up', left === 0);
          }
        }

        updatePortfolioPill();
      }

      // newest first, the page's order for ties: the batches are taken from the top of this order
      const portfolioOrder = portfolioItems
        .map((item, index) => ({ item, index, year: portfolioYear(item) }))
        .sort((a, b) => (b.year - a.year) || (a.index - b.index))
        .map((entry) => entry.item);

      const portfolioVisibleSet = () => new Set(portfolioOrder
        .filter((item) => matchesPortfolioFilter(item, activePortfolioFilter))
        .slice(0, portfolioShown));

      // Switching filters: Isotope animates only the cards that come and go, so when the new tab starts with
      // the same cards (All and SWE, say) nothing moved and it felt like the tab hadn't worked. The cards that
      // stay are dealt again, one after another, so every switch visibly refreshes the grid.
      const redealPortfolioCards = (cards) => {
        if (portfolioReduceMotion.matches) return;
        cards.forEach((item, index) => {
          const wrap = item.querySelector('.portfolio-wrap');
          if (!wrap || typeof wrap.animate !== 'function') return;
          wrap.getAnimations().forEach((anim) => { if (anim.id === 'redeal') anim.cancel(); });
          const anim = wrap.animate([
            { opacity: 0, transform: 'translateY(16px) scale(0.96)' },
            { opacity: 1, transform: 'none' }
          ], { duration: 420, delay: Math.min(index, 8) * 70, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'backwards' });
          anim.id = 'redeal';
        });
      }

      const arrangePortfolio = () => {
        const visible = portfolioVisibleSet();
        portfolioIsotope.arrange({
          filter: function(itemElem) {
            return visible.has(itemElem || this);
          }
        });

        updatePortfolioMoreButton();
      }

      // the pill shows while deep in a long list, and not when the button at the end is in sight anyway
      let portfolioPillShown = false;
      const updatePortfolioPill = () => {
        let show = false;
        if (portfolioShown > portfolioPillAfter) {
          const grid = portfolioContainer.getBoundingClientRect();
          const moreTop = portfolioMoreButton && !portfolioMoreButton.classList.contains('d-none')
            ? portfolioMoreButton.getBoundingClientRect().top
            : grid.bottom;
          show = grid.top < -120 && grid.bottom > window.innerHeight * 0.55 && moreTop > window.innerHeight - 20;
          if (show) {
            portfolioPill.style.setProperty('--pill-x', `${Math.round(grid.left + (grid.width / 2))}px`);
          }
        }
        if (show === portfolioPillShown) return;
        portfolioPillShown = show;
        portfolioPill.classList.toggle('is-shown', show);
        portfolioPill.tabIndex = show ? 0 : -1;
        if (!show && document.activeElement === portfolioPill && portfolioMoreButton) portfolioMoreButton.focus({ preventScroll: true });
      }
      let portfolioPillFrame = null;
      const queuePortfolioPill = () => {
        if (!portfolioPillFrame) portfolioPillFrame = requestAnimationFrame(() => { portfolioPillFrame = null; updatePortfolioPill(); });
      }
      window.addEventListener('scroll', queuePortfolioPill, { passive: true });
      window.addEventListener('resize', queuePortfolioPill);

      // Collapse: go back to the top of the section first, then fold the list away under the first few
      // (folding it first would pull the page out from under the reader)
      let portfolioCollapseTimer = null;
      const collapsePortfolio = (focusTarget) => {
        const top = portfolioSection.getBoundingClientRect().top + window.scrollY;
        const distance = Math.abs(window.scrollY - top);
        const finish = () => {
          clearTimeout(portfolioCollapseTimer);
          window.removeEventListener('scrollend', finish);
          portfolioShown = portfolioPreviewLimit;
          arrangePortfolio();
          if (focusTarget) focusTarget.focus({ preventScroll: true });
        }
        clearTimeout(portfolioCollapseTimer);
        if (distance < 4 || portfolioReduceMotion.matches) {
          window.scrollTo({ top, behavior: 'instant' });
          finish();
          return;
        }
        window.addEventListener('scrollend', finish);
        portfolioCollapseTimer = setTimeout(finish, Math.min(400 + (distance * 0.25), 1400)); // no scrollend (older Safari)
        window.scrollTo({ top, behavior: 'smooth' });
      }

      const showAllPortfolio = () => {
        portfolioShown = Infinity;
        arrangePortfolio();
      }
      portfolioContainer.addEventListener('portfolio:show-all', showAllPortfolio);

      portfolioIsotope.on('arrangeComplete', function() {
        AOS.refresh();
        queuePortfolioPill();
      });

      on('click', '#portfolio-flters li', function(e) {
        e.preventDefault();
        portfolioFilters.forEach(function(el) {
          el.classList.remove('filter-active');
        });
        this.classList.add('filter-active');

        const nextFilter = this.getAttribute('data-filter');
        if (nextFilter === activePortfolioFilter && portfolioShown === portfolioPreviewLimit) return;
        const before = portfolioVisibleSet();
        activePortfolioFilter = nextFilter;
        portfolioShown = portfolioPreviewLimit;
        arrangePortfolio();
        // the cards still shown, in their order on the grid
        redealPortfolioCards(portfolioOrder.filter((item) => before.has(item) && portfolioVisibleSet().has(item)));
      }, true);

      if (portfolioMoreButton) {
        portfolioMoreButton.addEventListener('click', function() {
          const total = matchingPortfolioItems().length;
          if (portfolioShown >= total) {
            collapsePortfolio(portfolioMoreButton);
            return;
          }
          portfolioShown = Math.min(portfolioShown, total) + portfolioBatch;
          arrangePortfolio();
        });
      }

      if (portfolioLessButton) {
        portfolioLessButton.addEventListener('click', () => collapsePortfolio(portfolioMoreButton));
      }

      portfolioPill.addEventListener('click', () => {
        collapsePortfolio(portfolioMoreButton);
      });

      arrangePortfolio();
    }

  });

  /**
   * Initiate portfolio lightbox
   */
  const portfolioLightbox = GLightbox({
    selector: '.portfolio-lightbox'
  });

  /**
   * Initiate portfolio details lightbox
   */
  const portfolioDetailsLightbox = GLightbox({
    selector: '.portfolio-details-lightbox',
    width: '90%',
    height: '90vh'
  });

  /**
   * Portfolio details slider
   */
  const portfolioDetailsSlider = select('.portfolio-details-slider');
  if (portfolioDetailsSlider) {
    const hasMultipleSlides = portfolioDetailsSlider.querySelectorAll('.swiper-slide').length > 1;
    portfolioDetailsSlider.classList.toggle('is-single-slide', !hasMultipleSlides);

    new Swiper(portfolioDetailsSlider, {
      speed: 400,
      loop: hasMultipleSlides,
      allowTouchMove: hasMultipleSlides,
      autoplay: hasMultipleSlides ? {
        delay: 5000,
        disableOnInteraction: false
      } : false,
      pagination: hasMultipleSlides ? {
        el: '.swiper-pagination',
        type: 'bullets',
        clickable: true
      } : false
    });
  }

  /**
   * Career journey stepper: starts empty and builds one checkpoint per press
   */
  const careerJourney = select('#career-journey');
  if (careerJourney) {
    const careerTrack = careerJourney.querySelector('.career-track');
    const careerTrackWrap = careerJourney.querySelector('.career-track-wrap');
    const careerStops = Array.from(careerJourney.querySelectorAll('.career-stop'));
    const careerNext = careerJourney.querySelector('.career-next');
    const careerNextText = careerNext.querySelector('.career-next-text');
    const careerNextIcon = careerNext.querySelector('i');
    const careerReset = careerJourney.querySelector('.career-reset');
    const careerDetail = careerJourney.querySelector('.career-detail');
    const careerDetailCount = careerDetail.querySelector('.career-detail-count');
    const careerDetailMeta = careerDetail.querySelector('.career-detail-meta');
    const careerDetailTitle = careerDetail.querySelector('.career-detail-title');
    const careerDetailSr = careerDetail.querySelector('.career-detail-sr');
    const careerDetailGhost = careerDetail.querySelector('.career-detail-ghost');
    const careerDetailTyped = careerDetail.querySelector('.career-detail-typed');
    const careerReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const lastCareerStop = careerStops.length - 1;
    const careerDrawMs = 600;
    let careerRevealed = -1;
    let careerActive = -1;
    let careerTypingTimer = null;
    let careerDrawTimer = null;

    careerTrack.style.setProperty('--career-count', careerStops.length);

    // The spark is positioned in px, so it needs the track's current width
    const syncCareerTrackWidth = () => {
      careerTrack.style.setProperty('--career-track-width', `${careerTrack.clientWidth}px`);
    };
    syncCareerTrackWidth();
    window.addEventListener('resize', syncCareerTrackWidth);

    // Scroll only the track sideways (never the page) so the active stop is centred on small screens
    const centerCareerStop = (index) => {
      const stop = careerStops[index];
      const target = careerTrack.offsetLeft + stop.offsetLeft + (stop.offsetWidth / 2) - (careerTrackWrap.clientWidth / 2);
      careerTrackWrap.scrollTo({
        left: Math.max(target, 0),
        behavior: careerReduceMotion.matches ? 'auto' : 'smooth'
      });
    };

    // After the stage opens or changes, scroll the page just enough to keep the whole block on screen.
    // If the block is taller than the screen, its top (heading + buttons) wins.
    let careerScrollTimer = null;
    const keepCareerInView = (waitMs) => {
      clearTimeout(careerScrollTimer);
      careerScrollTimer = setTimeout(() => {
        const rect = careerJourney.getBoundingClientRect();
        const margin = 16;
        let delta = 0;
        if (rect.bottom > window.innerHeight - margin) {
          delta = rect.bottom - (window.innerHeight - margin);
        }
        if (rect.top - delta < margin) {
          delta = rect.top - margin;
        }
        if (Math.abs(delta) > 1) {
          window.scrollBy({ top: delta, behavior: careerReduceMotion.matches ? 'auto' : 'smooth' });
        }
      }, careerReduceMotion.matches ? 0 : waitMs);
    };

    const typeCareerDetail = (text, delayMs) => {
      clearTimeout(careerTypingTimer);
      careerDetailSr.textContent = text;
      careerDetailGhost.textContent = text;

      if (careerReduceMotion.matches) {
        careerDetailTyped.textContent = text;
        careerDetailTyped.classList.remove('is-typing');
        return;
      }

      let typedLength = 0;
      careerDetailTyped.textContent = '';
      careerDetailTyped.classList.add('is-typing');
      const typeNext = () => {
        typedLength = Math.min(typedLength + 2, text.length);
        careerDetailTyped.textContent = text.slice(0, typedLength);
        if (typedLength < text.length) {
          careerTypingTimer = setTimeout(typeNext, 18);
        } else {
          careerDetailTyped.classList.remove('is-typing');
        }
      };
      careerTypingTimer = setTimeout(typeNext, delayMs);
    };

    const renderCareerControls = () => {
      const isStarted = careerRevealed >= 0;
      const isAtEnd = careerActive === lastCareerStop;
      careerNextText.textContent = !isStarted ? 'Begin' : (isAtEnd ? 'Restart' : 'Next milestone');
      careerNextIcon.className = !isStarted ? 'bi bi-play-fill' : (isAtEnd ? 'bi bi-arrow-counterclockwise' : 'bi bi-arrow-right');
      careerReset.hidden = !isStarted || isAtEnd;
    };

    const renderCareer = (detailDelayMs = 0) => {
      careerJourney.classList.toggle('is-started', careerRevealed >= 0);
      careerTrack.style.setProperty('--career-progress', Math.max(careerRevealed, 0));
      careerStops.forEach((stop, index) => {
        const node = stop.querySelector('.career-node');
        stop.classList.toggle('is-revealed', index <= careerRevealed);
        stop.classList.toggle('is-active', index === careerActive);
        if (index === careerActive) {
          node.setAttribute('aria-current', 'step');
        } else {
          node.removeAttribute('aria-current');
        }
      });
      renderCareerControls();

      if (careerActive < 0) return;
      const stop = careerStops[careerActive];
      careerDetailCount.textContent = `${careerActive + 1} / ${careerStops.length}`;
      careerDetailMeta.textContent = `${stop.dataset.date} · ${stop.dataset.place}`;
      careerDetailTitle.textContent = `${stop.querySelector('.career-role').textContent} · ${stop.querySelector('.career-org').textContent}`;
      careerDetail.classList.remove('is-changing');
      void careerDetail.offsetWidth;
      careerDetail.classList.add('is-changing');
      typeCareerDetail(stop.dataset.detail, detailDelayMs);
    };

    const goToCareerStop = (index) => {
      const target = Math.min(Math.max(index, 0), lastCareerStop);
      const isNewStop = target > careerRevealed;
      const reduce = careerReduceMotion.matches;
      // First stop waits for the stage to open; later stops wait for the line to reach them
      const enterDelayMs = reduce || !isNewStop ? 0 : (target === 0 ? 350 : careerDrawMs - 150);

      if (isNewStop) {
        syncCareerTrackWidth();
        const stop = careerStops[target];
        stop.style.setProperty('--career-enter-delay', `${enterDelayMs}ms`);
        stop.classList.add('is-entering');
        setTimeout(() => stop.classList.remove('is-entering'), enterDelayMs + 900);

        if (target > 0 && !reduce) {
          clearTimeout(careerDrawTimer);
          careerTrack.classList.add('is-drawing');
          careerDrawTimer = setTimeout(() => careerTrack.classList.remove('is-drawing'), careerDrawMs + 50);
        }
      }

      const isOpening = careerRevealed < 0;
      careerActive = target;
      careerRevealed = Math.max(careerRevealed, target);
      renderCareer(enterDelayMs);
      centerCareerStop(careerActive);
      // Wait for the stage's open animation on the first press; later steps only need a moment
      keepCareerInView(isOpening ? 650 : 80);
    };

    const resetCareer = () => {
      clearTimeout(careerTypingTimer);
      careerRevealed = -1;
      careerActive = -1;
      careerStops.forEach((stop) => stop.classList.remove('is-entering'));
      renderCareer();
      careerTrackWrap.scrollTo({ left: 0 });
    };

    careerNext.addEventListener('click', () => {
      if (careerActive === lastCareerStop) {
        resetCareer();
      } else {
        goToCareerStop(careerActive + 1);
      }
    });

    careerReset.addEventListener('click', () => {
      resetCareer();
      careerNext.focus();
    });

    careerStops.forEach((stop, index) => {
      stop.querySelector('.career-node').addEventListener('click', () => goToCareerStop(index));
    });

    careerTrack.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      goToCareerStop(careerActive + (event.key === 'ArrowRight' ? 1 : -1));
      careerStops[careerActive].querySelector('.career-node').focus();
    });

    renderCareer();
  }

  /**
   * Night sky (dark mode only), tuned to stay light:
   * - stars are tiny pre-rendered soft sprites; each one brightens and fades very slowly (8-20s)
   * - idle redraws run at 20-25fps (smooth for the twinkle); full frame rate only while a meteor is flying
   * - nothing runs in light mode, in a background tab, or for a sky that is off screen
   * - nothing is set up until the page has loaded and the browser is idle, so the loading spinner stays smooth
   * Hero: stars, Milky Way haze and a meteor shower, hidden behind the mountain in the photo
   * (the aurora is the original CSS one, made more intense in style.css).
   * Rest of the page: a dimmer fixed starfield with an occasional shooting star, behind the sections.
   */
  const startNightSky = () => {
  const skyHero = select('#hero');
  const heroSkyCanvas = select('#hero .hero-sky');
  if (skyHero && heroSkyCanvas && heroSkyCanvas.getContext) {
    const TAU = Math.PI * 2;
    const skyReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const skyIsDark = () => document.body.classList.contains('dark-mode');
    const skyIsDusk = () => document.body.classList.contains('dusk-mode'); // early evening: faint stars, no meteors
    const rand = (min, max) => min + (Math.random() * (max - min));
    const smoothstep = (edge0, edge1, value) => {
      const t = Math.min(Math.max((value - edge0) / (edge1 - edge0), 0), 1);
      return t * t * (3 - (2 * t));
    };
    const onIdle = (callback) => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(callback, { timeout: 2000 });
      else setTimeout(callback, 600);
    };

    // ---- Shared: soft star sprites (bright core, quick falloff, faint halo) in a few star colours
    const starSprites = ['255,255,255', '214,228,255', '255,238,214', '196,214,255'].map((tint) => {
      const sprite = document.createElement('canvas');
      sprite.width = 32;
      sprite.height = 32;
      const spriteCtx = sprite.getContext('2d');
      const glow = spriteCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      glow.addColorStop(0, `rgba(${tint},1)`);
      glow.addColorStop(0.1, `rgba(${tint},0.85)`);
      glow.addColorStop(0.25, `rgba(${tint},0.22)`);
      glow.addColorStop(0.55, `rgba(${tint},0.05)`);
      glow.addColorStop(1, `rgba(${tint},0)`);
      spriteCtx.fillStyle = glow;
      spriteCtx.fillRect(0, 0, 32, 32);
      return sprite;
    });

    // Many faint stars, few bright ones, like real star magnitudes. Normalized positions = no reshuffle on resize.
    const makeStars = (count, verticalSkew) => Array.from({ length: count }, () => {
      const magnitude = Math.pow(Math.random(), 2.8);
      const tint = Math.random();
      return {
        fx: Math.random(),
        fy: Math.pow(Math.random(), verticalSkew),
        size: 3.5 + (magnitude * 10),
        alpha: 0.3 + (magnitude * 0.7),
        sprite: starSprites[tint < 0.62 ? 0 : (tint < 0.8 ? 1 : (tint < 0.93 ? 2 : 3))],
        speed: rand(2.2, 4.4), // one blink every ~1.4-2.9s
        phase: rand(0, TAU)
      };
    });

    const drawStars = (ctx, stars, count, width, spanHeight, time, still, dim) => {
      for (let i = 0; i < count; i += 1) {
        const star = stars[i];
        const breath = still ? 0 : 0.5 + (0.5 * Math.sin((time * star.speed) + star.phase));
        const alpha = star.alpha * dim * (1 - breath); // fades fully out at the bottom of each blink, then glows back
        if (alpha < 0.01) continue; // invisible this frame: skip the draw
        ctx.globalAlpha = alpha;
        ctx.drawImage(star.sprite, (star.fx * width) - (star.size / 2), (star.fy * spanHeight) - (star.size / 2), star.size, star.size);
      }
      ctx.globalAlpha = 1;
    };

    // ---- Shared: meteors from one radiant (upper right), heading down-left, with a glowing head and tapering tail
    const createMeteorShower = ({ minGap, maxGap, burstChance, xRange, yRange, fireballChance }) => {
      let meteors = [];
      let nextAt = performance.now() + rand(minGap * 0.4, minGap);
      return {
        reset(now) {
          meteors = [];
          nextAt = now + rand(minGap * 0.4, minGap);
        },
        isActive(now) {
          return meteors.length > 0 || now >= nextAt;
        },
        draw(ctx, now, width, spanHeight) {
          if (now >= nextAt) {
            const fireball = Math.random() < fireballChance;
            const heading = (148 + rand(-7, 7)) * (Math.PI / 180);
            const speed = rand(700, 1250) * Math.min(1.4, Math.max(0.6, width / 1400));
            meteors.push({
              x: rand(xRange[0], xRange[1]) * width,
              y: rand(yRange[0], yRange[1]) * spanHeight,
              vx: Math.cos(heading) * speed,
              vy: Math.sin(heading) * speed,
              length: fireball ? rand(220, 340) : rand(90, 200),
              width: fireball ? rand(2, 2.8) : rand(1, 1.8),
              life: fireball ? rand(1.1, 1.6) : rand(0.55, 1.05),
              born: now,
              color: fireball ? '190,255,215' : (Math.random() < 0.5 ? '255,255,255' : '210,230,255')
            });
            nextAt = now + (Math.random() < burstChance ? rand(120, 420) : rand(minGap, maxGap));
          }

          meteors = meteors.filter((meteor) => (now - meteor.born) / 1000 < meteor.life);
          ctx.lineCap = 'round';
          // the area painted this frame (so the next frame clears just that, not the whole sky)
          let box = null;
          const grow = (x0, y0, x1, y1, pad) => {
            const bx = [Math.min(x0, x1) - pad, Math.min(y0, y1) - pad, Math.max(x0, x1) + pad, Math.max(y0, y1) + pad];
            box = box ? [Math.min(box[0], bx[0]), Math.min(box[1], bx[1]), Math.max(box[2], bx[2]), Math.max(box[3], bx[3])] : bx;
          };
          meteors.forEach((meteor) => {
            const age = (now - meteor.born) / 1000;
            const progress = age / meteor.life;
            const headX = meteor.x + (meteor.vx * age);
            const headY = meteor.y + (meteor.vy * age);
            const fade = Math.min(1, progress / 0.12) * (1 - smoothstep(0.55, 1, progress));
            const speed = Math.hypot(meteor.vx, meteor.vy);
            const tail = meteor.length * Math.min(1, (age * 6) + 0.2);
            const tailX = headX - ((meteor.vx / speed) * tail);
            const tailY = headY - ((meteor.vy / speed) * tail);

            grow(headX, headY, tailX, tailY, (meteor.width * 4) + 3);
            const trail = ctx.createLinearGradient(headX, headY, tailX, tailY);
            trail.addColorStop(0, `rgba(${meteor.color},${(0.95 * fade).toFixed(3)})`);
            trail.addColorStop(0.25, `rgba(${meteor.color},${(0.45 * fade).toFixed(3)})`);
            trail.addColorStop(1, `rgba(${meteor.color},0)`);
            ctx.strokeStyle = trail;
            ctx.globalAlpha = 0.18;
            ctx.lineWidth = meteor.width * 3.2;
            ctx.beginPath();
            ctx.moveTo(headX, headY);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.lineWidth = meteor.width;
            ctx.beginPath();
            ctx.moveTo(headX, headY);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();

            const head = ctx.createRadialGradient(headX, headY, 0, headX, headY, meteor.width * 4);
            head.addColorStop(0, `rgba(255,255,255,${fade.toFixed(3)})`);
            head.addColorStop(1, `rgba(${meteor.color},0)`);
            ctx.fillStyle = head;
            ctx.beginPath();
            ctx.arc(headX, headY, meteor.width * 4, 0, TAU);
            ctx.fill();
          });
          return box;
        }
      };
    };

    /*
     * Meteors get a canvas of their own, over the stars: while one flies, only the strip it crosses is
     * cleared and drawn each frame (at the screen's full rate), instead of the whole sky with every star.
     * The stars stay on their own canvas, redrawn a couple of dozen times a second for the twinkle.
     */
    const createMeteorLayer = (canvas, shower) => {
      const ctx = canvas.getContext('2d');
      let last = null; // what the previous frame painted
      let ratio = 1;
      return {
        resize(width, height, pixelRatio) {
          ratio = pixelRatio;
          canvas.width = Math.round(width * ratio);
          canvas.height = Math.round(height * ratio);
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          last = null;
        },
        clear() {
          if (!last) return;
          ctx.clearRect(last[0], last[1], last[2] - last[0], last[3] - last[1]);
          last = null;
        },
        // returns true while a meteor is (or is about to be) in the sky
        draw(now, width, spanHeight) {
          const active = shower.isActive(now);
          if (!active && !last) return false;
          this.clear();
          if (!active) return false;
          ctx.globalCompositeOperation = 'lighter';
          last = shower.draw(ctx, now, width, spanHeight);
          ctx.globalCompositeOperation = 'source-over';
          return true;
        }
      };
    };

    /* ============ Hero sky ============ */
    const heroCtx = heroSkyCanvas.getContext('2d');
    const milkyCanvas = document.createElement('canvas');
    const milkyCtx = milkyCanvas.getContext('2d');
    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');
    const heroStars = makeStars(380, 1.35);
    const heroShower = createMeteorShower({ minGap: 1400, maxGap: 4200, burstChance: 0.2, xRange: [0.35, 1.05], yRange: [-0.05, 0.32], fireballChance: 0.07 });
    const heroMeteorCanvas = document.createElement('canvas');
    heroMeteorCanvas.className = 'hero-sky hero-meteors';
    heroMeteorCanvas.setAttribute('aria-hidden', 'true');
    heroSkyCanvas.after(heroMeteorCanvas);
    const heroMeteors = createMeteorLayer(heroMeteorCanvas, heroShower);
    let heroWidth = 1;
    let heroHeight = 1;
    let heroSpan = 1;
    let heroFrame = null;
    let heroLastDraw = 0;
    let heroInView = true;
    let heroCoverage = 1; // share of the viewport the hero fills (for pausing the page sky)
    let milkyUrl = null;

    skyHero.classList.add('has-sky');

    /*
     * Where the sky is. The mountain's outline was traced once from assets/image/bg-image.jpg
     * (x, y as fractions of the 1920×1053 photo), so stars and meteors are hidden behind the rock
     * even when the page is opened as a local file (where reading the photo's pixels is blocked).
     * Everything also fades out towards the fog bank lower down.
     */
    const PHOTO_ASPECT = 1920 / 1053;
    const MOUNTAIN_RIDGE = [
      [0.43, 0.53], [0.46, 0.48], [0.487, 0.441], [0.5, 0.411], [0.512, 0.399], [0.525, 0.403], [0.537, 0.407],
      [0.55, 0.407], [0.562, 0.369], [0.575, 0.36], [0.6, 0.352], [0.613, 0.346], [0.625, 0.354], [0.637, 0.357],
      [0.65, 0.354], [0.662, 0.35], [0.675, 0.357], [0.688, 0.373], [0.7, 0.392], [0.713, 0.411], [0.725, 0.43],
      [0.738, 0.452], [0.75, 0.49], [0.762, 0.487], [0.775, 0.487], [0.787, 0.498], [0.8, 0.517], [0.812, 0.532],
      [0.825, 0.559], [0.838, 0.578], [0.85, 0.582], [0.863, 0.578], [0.875, 0.578], [0.887, 0.578], [0.9, 0.586],
      [0.912, 0.589], [0.925, 0.616], [0.938, 0.631], [0.95, 0.669], [0.963, 0.715], [0.975, 0.757], [1, 0.78]
    ];

    const buildSkyMask = () => {
      const scale = 4;
      const maskWidth = Math.max(1, Math.ceil(heroWidth / scale));
      const maskHeight = Math.max(1, Math.ceil(heroHeight / scale));
      maskCanvas.width = maskWidth;
      maskCanvas.height = maskHeight;

      // Open sky at the top, fading out into the fog
      const fade = maskCtx.createLinearGradient(0, 0, 0, maskHeight);
      fade.addColorStop(0, '#ffffff');
      fade.addColorStop(0.42, '#ffffff');
      fade.addColorStop(0.74, 'rgba(255, 255, 255, 0)');
      maskCtx.fillStyle = fade;
      maskCtx.fillRect(0, 0, maskWidth, maskHeight);

      // Cut out the mountain, placed exactly like the CSS background (`top right / cover`)
      const photoHeight = Math.max(maskHeight, maskWidth / PHOTO_ASPECT);
      const photoWidth = photoHeight * PHOTO_ASPECT;
      const left = maskWidth - photoWidth;
      maskCtx.globalCompositeOperation = 'destination-out';
      maskCtx.fillStyle = '#000000';
      maskCtx.beginPath();
      maskCtx.moveTo(left + (MOUNTAIN_RIDGE[0][0] * photoWidth), photoHeight);
      MOUNTAIN_RIDGE.forEach(([x, y]) => maskCtx.lineTo(left + (x * photoWidth), y * photoHeight));
      maskCtx.lineTo(left + photoWidth, photoHeight);
      maskCtx.closePath();
      maskCtx.fill();
      maskCtx.globalCompositeOperation = 'source-over';
      // Hand the mask to CSS once: the compositor applies it, instead of a full-canvas composite every frame
      const maskUrl = `url(${maskCanvas.toDataURL('image/png')})`;
      [heroSkyCanvas, heroMeteorCanvas].forEach((canvas) => {
        canvas.style.webkitMaskImage = maskUrl;
        canvas.style.maskImage = maskUrl;
      });
    };

    // Milky Way: a faint diagonal haze with fine dust, rendered once at half size
    const buildMilkyWay = () => {
      const width = Math.max(1, Math.ceil(heroWidth / 2));
      const height = Math.max(1, Math.ceil(heroSpan / 2));
      milkyCanvas.width = width;
      milkyCanvas.height = height;
      milkyCtx.clearRect(0, 0, width, height);
      const startX = width * 0.3;
      const startY = height * 0.95;
      const endX = width * 1.05;
      const endY = -height * 0.05;
      const angle = Math.atan2(endY - startY, endX - startX);
      const length = Math.hypot(endX - startX, endY - startY);

      milkyCtx.save();
      milkyCtx.translate((startX + endX) / 2, (startY + endY) / 2);
      milkyCtx.rotate(angle);
      milkyCtx.scale(1, 0.16);
      const haze = milkyCtx.createRadialGradient(0, 0, 0, 0, 0, length / 2);
      haze.addColorStop(0, 'rgba(180, 195, 255, 0.09)');
      haze.addColorStop(0.5, 'rgba(160, 180, 240, 0.045)');
      haze.addColorStop(1, 'rgba(160, 180, 240, 0)');
      milkyCtx.fillStyle = haze;
      milkyCtx.beginPath();
      milkyCtx.arc(0, 0, length / 2, 0, TAU);
      milkyCtx.fill();
      milkyCtx.restore();

      const dust = Math.round(width * 0.9);
      for (let i = 0; i < dust; i += 1) {
        const along = Math.random();
        const across = (Math.random() + Math.random() + Math.random() - 1.5) * length * 0.05; // roughly gaussian
        const x = startX + ((endX - startX) * along) - (Math.sin(angle) * across);
        const y = startY + ((endY - startY) * along) + (Math.cos(angle) * across);
        milkyCtx.fillStyle = `rgba(220, 228, 255, ${rand(0.05, 0.22).toFixed(3)})`;
        milkyCtx.fillRect(x, y, 0.8, 0.8);
      }
      // Show it as the canvas background (also covered by the CSS mask), so it is not redrawn every frame
      heroSkyCanvas.style.backgroundSize = `100% ${Math.round(heroSpan)}px`;
      milkyCanvas.toBlob((blob) => {
        if (!blob) return;
        if (milkyUrl) URL.revokeObjectURL(milkyUrl);
        milkyUrl = URL.createObjectURL(blob);
        heroSkyCanvas.style.backgroundImage = `url(${milkyUrl})`;
      });
    };

    const drawHeroSky = (now, force) => {
      const still = skyReduceMotion.matches;
      // meteors: every frame while one flies (only their own strip; nothing at all otherwise)
      if (!still && !skyIsDusk() && skyIsDark()) heroMeteors.draw(now, heroWidth, heroSpan);
      else heroMeteors.clear();
      // stars: ~25fps is plenty for a slow twinkle
      if (!force && now - heroLastDraw < 40) return;
      heroLastDraw = now;

      heroCtx.clearRect(0, 0, heroWidth, heroHeight);
      if (!skyIsDark()) return;
      const time = still ? 0 : now / 1000;

      heroCtx.globalCompositeOperation = 'lighter';
      drawStars(heroCtx, heroStars, Math.min(heroStars.length, Math.round((heroWidth * heroSpan) / 3800)), heroWidth, heroSpan, time, still, 1);
      heroCtx.globalCompositeOperation = 'source-over';
      // The mountain mask and the Milky Way are applied by CSS (see buildSkyMask / buildMilkyWay)
    };

    const heroLoop = (now) => {
      heroFrame = requestAnimationFrame(heroLoop);
      drawHeroSky(now, false);
    };

    const resizeHeroSky = () => {
      const rect = skyHero.getBoundingClientRect();
      heroWidth = Math.max(1, Math.round(rect.width));
      heroHeight = Math.max(1, Math.round(rect.height));
      heroSpan = Math.min(heroHeight, window.innerHeight) * 0.82; // where the sky is
      const ratio = Math.min(window.devicePixelRatio || 1, heroWidth < 768 ? 1.25 : 1.5);
      // the stars are soft dots: a lighter canvas is enough for them (less to redraw); meteors stay crisp
      const starRatio = Math.min(ratio, 1.25);
      heroSkyCanvas.width = Math.round(heroWidth * starRatio);
      heroSkyCanvas.height = Math.round(heroHeight * starRatio);
      heroCtx.setTransform(starRatio, 0, 0, starRatio, 0, 0);
      heroMeteors.resize(heroWidth, heroHeight, ratio);
      buildSkyMask();
      buildMilkyWay();
      drawHeroSky(performance.now(), true);
    };

    /* ============ Page sky (behind the other sections) ============ */
    let pageCanvas = null;
    let pageCtx = null;
    let pageStars = null;
    let pageShower = null;
    let pageMeteorCanvas = null;
    let pageMeteors = null;
    let pageWidth = 1;
    let pageHeight = 1;
    let pageFrame = null;
    let pageLastDraw = 0;

    const drawPageSky = (now, force) => {
      const still = skyReduceMotion.matches;
      if (!still && !skyIsDusk() && skyIsDark()) pageMeteors.draw(now, pageWidth, pageHeight);
      else pageMeteors.clear();
      if (!force && now - pageLastDraw < 50) return; // ~20fps for the stars
      pageLastDraw = now;
      pageCtx.clearRect(0, 0, pageWidth, pageHeight);
      if (!skyIsDark()) return;
      const time = still ? 0 : now / 1000;
      pageCtx.globalCompositeOperation = 'lighter';
      drawStars(pageCtx, pageStars, Math.min(pageStars.length, Math.round((pageWidth * pageHeight) / 6500)), pageWidth, pageHeight, time, still, 0.75);
      pageCtx.globalCompositeOperation = 'source-over';
    };

    const pageLoop = (now) => {
      pageFrame = requestAnimationFrame(pageLoop);
      drawPageSky(now, false);
    };

    const resizePageSky = () => {
      if (!pageCanvas) return;
      pageWidth = Math.max(1, window.innerWidth);
      pageHeight = Math.max(1, window.innerHeight);
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      pageCanvas.width = Math.round(pageWidth * ratio);
      pageCanvas.height = Math.round(pageHeight * ratio);
      pageCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      pageMeteors.resize(pageWidth, pageHeight, ratio);
      drawPageSky(performance.now(), true);
    };

    /* ============ Run only when it can be seen ============ */
    const updateSkies = () => {
      const dark = skyIsDark();
      // (also stopped while a lightbox covers the page: GLightbox puts .glightbox-open on the body)
      const canAnimate = dark && !document.hidden && !skyReduceMotion.matches && !document.body.classList.contains('glightbox-open');
      heroSkyCanvas.classList.toggle('is-on', dark);
      heroMeteorCanvas.classList.toggle('is-on', dark);

      if (canAnimate && heroInView) {
        if (!heroFrame) {
          heroShower.reset(performance.now());
          heroFrame = requestAnimationFrame(heroLoop);
        }
      } else {
        if (heroFrame) cancelAnimationFrame(heroFrame);
        heroFrame = null;
        drawHeroSky(performance.now(), true); // still frame (reduced motion) or clear (light mode)
      }

      if (!pageCanvas) return;
      pageCanvas.classList.toggle('is-on', dark);
      pageMeteorCanvas.classList.toggle('is-on', dark);
      if (canAnimate && heroCoverage < 0.85) {
        if (!pageFrame) {
          pageShower.reset(performance.now());
          pageFrame = requestAnimationFrame(pageLoop);
        }
      } else {
        if (pageFrame) cancelAnimationFrame(pageFrame);
        pageFrame = null;
        drawPageSky(performance.now(), true);
      }
    };

    let skyResizeFrame = null;
    const queueSkyResize = () => {
      if (skyResizeFrame) return;
      skyResizeFrame = requestAnimationFrame(() => {
        skyResizeFrame = null;
        resizeHeroSky();
        resizePageSky();
      });
    };

    resizeHeroSky();
    if ('ResizeObserver' in window) {
      new ResizeObserver(queueSkyResize).observe(skyHero);
    }
    window.addEventListener('resize', queueSkyResize);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        const entry = entries[0];
        heroInView = entry.isIntersecting;
        heroCoverage = entry.intersectionRect.height / Math.max(window.innerHeight, 1);
        updateSkies();
      }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 0.85, 0.95, 1] }).observe(skyHero);
    }

    new MutationObserver(updateSkies).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', updateSkies);
    if (skyReduceMotion.addEventListener) skyReduceMotion.addEventListener('change', updateSkies);
    updateSkies();

    // The page-wide sky is not needed for first paint: build it when the browser is idle
    onIdle(() => {
      pageCanvas = document.createElement('canvas');
      pageCanvas.className = 'page-sky';
      pageCanvas.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(pageCanvas, document.body.firstChild);
      pageCtx = pageCanvas.getContext('2d');
      pageStars = makeStars(320, 1);
      pageShower = createMeteorShower({ minGap: 5000, maxGap: 13000, burstChance: 0.1, xRange: [0.25, 1.05], yRange: [-0.05, 0.45], fireballChance: 0.04 });
      pageMeteorCanvas = document.createElement('canvas');
      pageMeteorCanvas.className = 'page-sky page-meteors';
      pageMeteorCanvas.setAttribute('aria-hidden', 'true');
      pageCanvas.after(pageMeteorCanvas);
      pageMeteors = createMeteorLayer(pageMeteorCanvas, pageShower);
      resizePageSky();
      updateSkies();
    });
  }
  };

  // Wait for the page (and the loading spinner) to finish, then for an idle moment
  const scheduleNightSky = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(startNightSky, { timeout: 1500 });
    else setTimeout(startNightSky, 300);
  };
  whenWelcomeDone(scheduleNightSky);

  /**
   * Words round a circle (the award seals, the postmark): spaced to fill the ring exactly.
   * Done by measuring rather than with SVG textLength, which Safari lays out badly on a curved path.
   */
  const fitRingText = () => {
    select('textPath[data-fit]', true).forEach((path) => {
      const text = path.parentNode;
      const chars = path.textContent.length;
      text.style.letterSpacing = '0px';
      let natural = 0;
      try { natural = path.getComputedTextLength(); } catch (error) { return; }
      if (!natural || !chars) return;
      const spacing = (Number(path.dataset.fit) - natural) / chars;
      text.style.letterSpacing = `${spacing.toFixed(3)}px`;
    });
  };
  fitRingText();
  window.addEventListener('load', fitRingText);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitRingText);

  /**
   * Recognition: the awards and the client reviews, each as a deck of cards. The front card can be thrown off to either side
   * (drag or swipe it), or the arrows / arrow keys used; a thrown card goes to the back of the deck.
   * While in view it turns by itself, pausing on hover or focus, until the visitor takes over.
   */
  const initCardDeck = (reviewDeck) => {
    const reviewCards = [...reviewDeck.querySelectorAll('.review-card')];
    const reviewProgress = reviewDeck.querySelector('.review-progress');
    const reviewCount = reviewDeck.querySelector('.review-count');
    const reviewReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const REVIEW_INTERVAL = 7000;
    let reviewOrder = reviewCards.map((card, index) => index); // reviewOrder[0] is the card on top
    let reviewBusy = false;
    let reviewAutoplay = !reviewReduceMotion.matches && reviewCards.length > 1;
    let reviewInView = false;
    let reviewHovered = false;
    let reviewFocused = false;
    let reviewHeld = false;              // pressed on: the deck waits rather than turn under the finger

    const reviewSegments = reviewCards.map(() => {
      const segment = document.createElement('span');
      reviewProgress.appendChild(segment);
      return segment;
    });
    reviewDeck.style.setProperty('--review-interval', `${REVIEW_INTERVAL}ms`);
    // a deck with data-offset waits that long before its first turn, so two decks side by side take turns
    const reviewOffset = Number(reviewDeck.dataset.offset) || 0;
    if (reviewOffset) {
      reviewDeck.style.setProperty('--review-offset', `${reviewOffset}ms`);
      reviewDeck.classList.add('is-first-cycle');
    }
    const reviewStackEl = reviewDeck.querySelector('.review-stack');

    // Each card's natural height, so the deck takes the size of the card on top: a short review, a short card
    let reviewHeights = [];
    let reviewMeasuredWidth = 0;
    const measureReviews = () => {
      reviewStackEl.classList.add('is-measuring');
      reviewHeights = reviewCards.map((card) => Math.max(card.offsetHeight, 200));
      reviewStackEl.classList.remove('is-measuring');
      reviewMeasuredWidth = reviewStackEl.clientWidth;
      reviewStackEl.style.setProperty('--review-max', `${Math.max(...reviewHeights)}px`);
    }

    const sizeReviewDeck = () => {
      const height = reviewHeights[reviewOrder[0]];
      if (height) reviewStackEl.style.setProperty('--review-h', `${height}px`);
    }

    const renderReviews = () => {
      reviewOrder.forEach((cardIndex, position) => {
        const card = reviewCards[cardIndex];
        card.dataset.pos = position <= 2 ? String(position) : 'hidden';
        card.setAttribute('aria-label', `${cardIndex + 1} of ${reviewCards.length}`);
        if (position === 0) {
          card.removeAttribute('aria-hidden');
          card.inert = false;
        } else {
          card.setAttribute('aria-hidden', 'true');
          card.inert = true;
        }
      });
      const current = reviewOrder[0];
      reviewSegments.forEach((segment, index) => {
        segment.classList.toggle('is-active', index === current);
        segment.classList.toggle('is-done', index < current);
      });
      reviewCount.textContent = `${current + 1} / ${reviewCards.length}`;
      sizeReviewDeck();
    }

    const updateReviewPlayback = () => {
      reviewDeck.classList.toggle('is-playing', reviewAutoplay && reviewInView);
      reviewDeck.classList.toggle('is-paused', reviewHovered || reviewFocused || reviewHeld || document.hidden);
    }

    const stopReviewAutoplay = () => {
      reviewAutoplay = false;
      updateReviewPlayback();
    }

    // Which way this deck sends its cards: away from its neighbour (data-throw="right" on the right-hand deck)
    const reviewSide = reviewDeck.dataset.throw === 'right' ? 'right' : 'left';

    // How far the card behind has come forward (0 at rest, 1 ready to take the top): set while dragging
    const setReviewReveal = (value) => {
      reviewDeck.style.setProperty('--reveal', value ? value.toFixed(3) : '0');
    }

    /*
     * Cards move as in a real deck. Next: the top card swings out to the side, round behind the deck and in as
     * the last card, while the one behind it takes the top straight away (so it shows through). Previous: the
     * last card swings out from behind the deck and round onto the top.
     * The move is one continuous curve (never stopping at the side), drawn as many small steps; the card
     * changes between in front of and behind the deck at the far point of the swing, where it is clear of
     * the deck, so the change is never seen. Rest positions match the CSS for data-pos 0, 1, 2 and hidden.
     */
    const REVIEW_CYCLE_MS = 720;
    const REVIEW_STEPS = 30;
    const REVIEW_REST = [
      { y: 0, scale: 1, opacity: 1 },
      { y: 14, scale: 0.95, opacity: 0.8 },
      { y: 27, scale: 0.9, opacity: 0.5 },
      { y: 32, scale: 0.86, opacity: 0 }
    ];
    const reviewRest = (position) => REVIEW_REST[Math.min(position, REVIEW_REST.length - 1)];
    const reviewPose = (x, y, rotate, scale) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rotate.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
    // far enough out to the side to be clear of the deck (a little past its width)
    const reviewOutDistance = (card) => card.offsetWidth + 24;
    const canAnimateReviews = typeof Element !== 'undefined' && 'animate' in Element.prototype;
    const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
    const easeOutSine = (t) => Math.sin((Math.PI * t) / 2);
    const REVIEW_LOOP = 22; // px the card rises going out and drops coming round behind (so it never stalls at the side)
    const smooth = (t) => t * t * (3 - (2 * t));
    const lerp = (a, b, t) => a + ((b - a) * t);

    // Keyframes for a swing: pose(u) gives the card's pose along the path (u 0 to 1), timing(t) maps time to
    // u; the stacking changes at the far point (u = 0.5). Returns the keyframes and when (0 to 1) u reaches 0.5
    const buildReviewSwing = (pose, timing, zBefore, zAfter) => {
      const frames = [];
      let crossAt = 0.5;
      let crossed = false;
      for (let i = 0; i <= REVIEW_STEPS; i++) {
        const t = i / REVIEW_STEPS;
        const u = timing(t);
        if (!crossed && u >= 0.5 && i > 0) {
          // the exact time the far point is reached, between this step and the one before
          const tPrev = (i - 1) / REVIEW_STEPS;
          const uPrev = timing(tPrev);
          crossAt = tPrev + ((t - tPrev) * ((0.5 - uPrev) / Math.max(u - uPrev, 1e-6)));
          const far = pose(0.5);
          frames.push({ offset: crossAt, transform: far.transform, opacity: far.opacity, zIndex: zBefore });
          frames.push({ offset: crossAt, transform: far.transform, opacity: far.opacity, zIndex: zAfter });
          crossed = true;
        }
        const p = pose(u);
        frames.push({ offset: t, transform: p.transform, opacity: p.opacity, zIndex: u >= 0.5 ? zAfter : zBefore });
      }
      return { frames, crossAt };
    }

    // Run a card's move; while it runs the card's own transitions stand aside (they would override it).
    // A new turn asked for meanwhile (a quick second swipe or click) ends the move at once and goes on.
    let reviewMove = null;
    const cycleReviewCard = (card, frames, faceCard, faceAt) => {
      card.classList.add('is-cycling');
      const animation = card.animate(frames, { duration: REVIEW_CYCLE_MS, easing: 'linear', fill: 'none' });
      const faceTimer = setTimeout(() => faceCard.classList.remove('keeps-face'), REVIEW_CYCLE_MS * faceAt);
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(faceTimer);
        card.classList.remove('is-cycling');
        faceCard.classList.remove('keeps-face');
        reviewMove = null;
        reviewBusy = false;
      };
      animation.addEventListener('finish', finish);
      animation.addEventListener('cancel', finish);
      reviewMove = { animation, finish };
    }

    const settleReviewMove = () => {
      if (!reviewMove) return;
      const { animation, finish } = reviewMove;
      try { animation.finish(); } catch (error) { /* already done */ }
      finish();
    }

    // from: where a dragged card was let go ({ x, y, rotate }), so the swing carries on from there
    const nextReview = (side = reviewSide, from = null) => {
      settleReviewMove();
      if (reviewBusy || reviewCards.length < 2) return;
      const top = reviewCards[reviewOrder[0]];
      reviewDeck.classList.remove('is-first-cycle');
      reviewOrder.push(reviewOrder.shift());
      setReviewReveal(0);
      if (reviewReduceMotion.matches || !canAnimateReviews) {
        resetReviewCard(top);
        renderReviews();
        return;
      }
      reviewBusy = true;
      const direction = side === 'right' ? 1 : -1;
      const out = reviewOutDistance(top);
      const start = from || { x: 0, y: 0, rotate: 0 };
      const rest = reviewRest(reviewCards.length - 1);
      top.classList.remove('is-dragging');
      top.style.transform = '';
      top.classList.add('keeps-face');
      renderReviews();
      const { frames, crossAt } = buildReviewSwing((u) => {
        const swing = Math.sin(Math.PI * u);           // 0 at both ends, 1 at the far point
        const settle = smooth(u);
        return {
          transform: reviewPose(
            lerp(start.x, 0, u) + (direction * out * swing),
            // out and up, then down round behind: still moving (downward) at the far point
            lerp(start.y, rest.y, settle) - (REVIEW_LOOP * Math.sin(2 * Math.PI * u)) - (6 * swing),
            lerp(start.rotate, 0, u) + (direction * 7 * swing),
            lerp(1, rest.scale, settle)
          ),
          opacity: u < 0.5 ? 1 : lerp(1, rest.opacity, smooth((u - 0.5) * 2))
        };
      }, from ? easeOutSine : easeInOutSine, 4, 0);
      // once it is behind the deck its face fades like the other cards at the back
      cycleReviewCard(top, frames, top, crossAt);
    }

    const previousReview = () => {
      settleReviewMove();
      if (reviewBusy || reviewCards.length < 2) return;
      const back = reviewCards[reviewOrder[reviewOrder.length - 1]];
      const oldTop = reviewCards[reviewOrder[0]];
      const rest = reviewRest(reviewCards.length - 1);
      reviewOrder.unshift(reviewOrder.pop());
      reviewDeck.classList.remove('is-first-cycle');
      setReviewReveal(0);
      if (reviewReduceMotion.matches || !canAnimateReviews) {
        renderReviews();
        return;
      }
      reviewBusy = true;
      const direction = reviewSide === 'right' ? 1 : -1;
      const out = reviewOutDistance(back);
      // the card on top keeps its face until the incoming one comes over it
      oldTop.classList.add('keeps-face');
      renderReviews();
      const { frames, crossAt } = buildReviewSwing((u) => {
        const swing = Math.sin(Math.PI * u);
        const settle = smooth(u);
        return {
          transform: reviewPose(
            direction * out * swing,
            // out from low behind the deck, rising as it comes round, and down onto the top
            lerp(rest.y, 0, settle) + (REVIEW_LOOP * Math.sin(2 * Math.PI * u)) - (6 * swing),
            direction * 7 * swing,
            lerp(rest.scale, 1, settle)
          ),
          opacity: u < 0.5 ? lerp(rest.opacity, 1, smooth(Math.min(u * 3, 1))) : 1
        };
      }, easeInOutSine, 0, 5);
      cycleReviewCard(back, frames, oldTop, Math.min(crossAt + 0.12, 0.95));
    }

    reviewDeck.querySelector('.review-next').addEventListener('click', () => { stopReviewAutoplay(); nextReview(); });
    reviewDeck.querySelector('.review-prev').addEventListener('click', () => { stopReviewAutoplay(); previousReview(); });
    reviewDeck.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') { event.preventDefault(); stopReviewAutoplay(); nextReview(); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); stopReviewAutoplay(); previousReview(); }
    });

    // Turning by itself: the active progress segment fills up, and when it is full the next card comes
    reviewProgress.addEventListener('animationend', () => {
      if (reviewAutoplay && reviewInView) nextReview();
    });
    reviewDeck.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') { reviewHovered = true; updateReviewPlayback(); } });
    reviewDeck.addEventListener('pointerleave', () => { reviewHovered = false; updateReviewPlayback(); });
    reviewDeck.addEventListener('focusin', () => { reviewFocused = true; updateReviewPlayback(); });
    reviewDeck.addEventListener('focusout', () => { reviewFocused = reviewDeck.contains(document.activeElement); updateReviewPlayback(); });
    document.addEventListener('visibilitychange', updateReviewPlayback);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        reviewInView = entries[entries.length - 1].isIntersecting;
        updateReviewPlayback();
      }, { threshold: 0.45 }).observe(reviewDeck);
    }

    // Dragging the top card: it follows the finger, and thrown far or fast enough it goes to the back.
    // The press is watched on the whole window, not just the deck: a quick flick can leave the deck before it
    // counts as a drag, and the release (wherever it happens) must still end it, or the card would latch on to
    // the pointer. While pressed, the deck does not turn by itself under the finger.
    let reviewDrag = null;
    const reviewStack = reviewDeck.querySelector('.review-stack');
    const reviewThrowDistance = (card) => Math.min(130, card.offsetWidth * 0.28); // dragged this far, it goes

    function resetReviewCard(card) {
      card.classList.remove('is-dragging');
      card.style.transform = '';
      setReviewReveal(0);
    }

    const stopWatchingReviewDrag = () => {
      window.removeEventListener('pointermove', moveReviewDrag);
      window.removeEventListener('pointerup', endReviewDrag);
      window.removeEventListener('pointercancel', endReviewDrag);
      window.removeEventListener('blur', cancelReviewDrag);
    }

    const finishReviewDrag = (event, cancelled) => {
      const { card, dx, vx, active, id } = reviewDrag;
      reviewDrag = null;
      stopWatchingReviewDrag();
      reviewHeld = false;
      reviewDeck.classList.remove('is-dragging');
      try { if (card.hasPointerCapture(id)) card.releasePointerCapture(id); } catch (error) { /* already released */ }
      updateReviewPlayback();
      if (!active) return;
      const far = Math.abs(dx) > reviewThrowDistance(card);
      const fast = Math.abs(vx) > 0.55 && Math.abs(dx) > 30;
      if (!cancelled && (far || fast) && !reviewBusy && reviewOrder[0] === reviewCards.indexOf(card)) {
        nextReview(dx < 0 ? 'left' : 'right', { x: dx, y: Math.abs(dx) * -0.04, rotate: dx * 0.035 });
      } else {
        resetReviewCard(card);
      }
    }

    function moveReviewDrag(event) {
      if (!reviewDrag || event.pointerId !== reviewDrag.id) return;
      // the button is no longer down (its release was missed): end it here
      if (event.pointerType !== 'touch' && event.buttons === 0) { finishReviewDrag(event, false); return; }
      const dx = event.clientX - reviewDrag.x;
      const dy = event.clientY - reviewDrag.y;
      if (!reviewDrag.active) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { finishReviewDrag(event, true); return; } // scrolling the page
        if (Math.abs(dx) < 8) return;
        reviewDrag.active = true;
        stopReviewAutoplay();
        try { reviewDrag.card.setPointerCapture(event.pointerId); } catch (error) { /* pointer already gone */ }
        reviewDrag.card.classList.add('is-dragging');
        reviewDeck.classList.add('is-dragging');
        if (window.getSelection) window.getSelection().removeAllRanges();
      }
      const dt = Math.max(event.timeStamp - reviewDrag.lastT, 1);
      reviewDrag.vx = (event.clientX - reviewDrag.lastX) / dt;
      reviewDrag.lastX = event.clientX;
      reviewDrag.lastT = event.timeStamp;
      reviewDrag.dx = dx;
      setReviewReveal(Math.min(Math.abs(dx) / reviewThrowDistance(reviewDrag.card), 1));
      reviewDrag.card.style.transform = `translate3d(${dx}px, ${Math.abs(dx) * -0.04}px, 0) rotate(${dx * 0.035}deg)`;
    }

    function endReviewDrag(event) {
      if (!reviewDrag || event.pointerId !== reviewDrag.id) return;
      finishReviewDrag(event, event.type === 'pointercancel');
    }

    function cancelReviewDrag() {
      if (reviewDrag) finishReviewDrag(null, true);
    }

    reviewStack.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
      // a new press means any earlier one is over, even if its release never came (a long press that selected
      // text, a context menu, a system gesture): let it go, so it can't block every swipe after it
      if (reviewDrag) finishReviewDrag(null, true);
      settleReviewMove(); // a card still on its way round: it lands now, and the new top can be taken
      const card = event.target.closest('.review-card[data-pos="0"]');
      if (!card) return;
      reviewDrag = { card, id: event.pointerId, type: event.pointerType, x: event.clientX, y: event.clientY, dx: 0, active: false, lastX: event.clientX, lastT: event.timeStamp, vx: 0 };
      reviewHeld = true;
      updateReviewPlayback();
      window.addEventListener('pointermove', moveReviewDrag);
      window.addEventListener('pointerup', endReviewDrag);
      window.addEventListener('pointercancel', endReviewDrag);
      window.addEventListener('blur', cancelReviewDrag);
    });
    // a text selection or picture in the card must not turn into a browser drag (that would swallow the release)
    reviewStack.addEventListener('dragstart', (event) => event.preventDefault());
    // a press that turns into selecting text (or opens the long-press menu) is not a swipe: drop it before it moves
    // (a mouse press starts a selection straight away, so for the mouse only the menu counts; a touch selects on a long press)
    const dropReviewPress = (event) => {
      if (!reviewDrag || reviewDrag.active) return;
      if (event.type === 'selectstart' && reviewDrag.type === 'mouse') return;
      finishReviewDrag(null, true);
    };
    reviewStack.addEventListener('selectstart', dropReviewPress);
    reviewStack.addEventListener('contextmenu', dropReviewPress);
    reviewStack.addEventListener('lostpointercapture', (event) => {
      // only the card's own hold on the pointer: on touch, the element first touched lets go when the card takes over
      if (reviewDrag && reviewDrag.active && event.pointerId === reviewDrag.id && event.target === reviewDrag.card) finishReviewDrag(event, false);
    });

    const remeasureReviews = () => {
      measureReviews();
      sizeReviewDeck();
    }
    window.addEventListener('resize', () => {
      if (reviewStackEl.clientWidth !== reviewMeasuredWidth) remeasureReviews();
    });
    window.addEventListener('load', remeasureReviews);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasureReviews);

    measureReviews();
    renderReviews();
    updateReviewPlayback();
  };
  select('#recognition .review-deck', true).forEach(initCardDeck);

  /**
   * Animation on scroll
   */
  window.addEventListener('load', () => {
    AOS.init({
      duration: 1000,
      easing: 'ease-in-out',
      once: true,
      mirror: false
    })
  });

  /**
   * Oversized image guard
   * Screenshots added without compression (4000px+ PNGs, phone photos) can use hundreds of MB once
   * decoded, which makes phones (iOS Safari especially) kill and reload the tab. Every image is
   * checked after it loads; anything bigger than the page can show is redrawn at a safe size in the
   * background, one at a time, and swapped in so the big original can be released.
   * Full-screen lightbox images get a higher limit so they stay sharp when zoomed.
   */
  (() => {
    if (!window.URL || !URL.createObjectURL || !('toBlob' in HTMLCanvasElement.prototype)) return;

    const PAGE_LIMIT = { edge: 1600, pixels: 1600 * 1200 };
    const VIEWER_LIMIT = { edge: 2560, pixels: 2560 * 1600 };
    const seen = new WeakSet();
    const cache = new Map();
    const queue = [];
    let busy = false;
    const idle = (callback) => whenWelcomeDone(() => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(callback, { timeout: 1500 });
      else setTimeout(callback, 120);
    });

    const fitSize = (width, height, limit) => {
      const scale = Math.min(1, limit.edge / Math.max(width, height), Math.sqrt(limit.pixels / (width * height)));
      // Leave images that are only a little over the limit alone; re-encoding them gains nothing.
      return scale < 0.9 ? { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) } : null;
    };

    const loadSource = async (img, src) => {
      const url = new URL(src, location.href);
      if (url.origin === location.origin || img.crossOrigin) return img;
      // Cross-origin pixels can only be read through CORS (GitHub raw files allow it); otherwise keep the original.
      const response = await fetch(url.href, { mode: 'cors', credentials: 'omit' });
      if (!response.ok || !window.createImageBitmap) throw new Error('unreadable');
      return createImageBitmap(await response.blob());
    };

    const redraw = (source, sourceWidth, sourceHeight, size) => {
      // Halve in steps so text in screenshots stays crisp instead of turning grainy.
      let canvas = null;
      let current = source;
      let width = sourceWidth;
      let height = sourceHeight;
      do {
        width = Math.max(size.width, Math.round(width / 2));
        height = Math.max(size.height, Math.round(height / 2));
        const next = document.createElement('canvas');
        next.width = width;
        next.height = height;
        const ctx = next.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(current, 0, 0, width, height);
        if (canvas) canvas.width = canvas.height = 0;
        canvas = next;
        current = next;
      } while (width > size.width || height > size.height);
      return canvas;
    };

    const shrink = (img, src, size, key) => {
      if (!cache.has(key)) {
        cache.set(key, (async () => {
          const source = await loadSource(img, src);
          const canvas = redraw(source, img.naturalWidth, img.naturalHeight, size);
          if (source.close) source.close();
          const type = /\.png([?#]|$)/i.test(src) ? 'image/png' : 'image/jpeg';
          const blob = await new Promise((resolve, reject) => {
            canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('encode'))), type, 0.9);
          });
          canvas.width = canvas.height = 0;
          return URL.createObjectURL(blob);
        })().catch(() => null));
      }
      return cache.get(key);
    };

    const pump = () => {
      if (busy || !queue.length) return;
      busy = true;
      idle(async () => {
        const job = queue.shift();
        const url = await shrink(job.img, job.src, job.size, job.key);
        if (url && job.img.isConnected && (job.img.currentSrc || job.img.src) === job.src) {
          job.img.dataset.fullSrc = job.src;
          job.img.removeAttribute('srcset');
          job.img.src = url;
        }
        busy = false;
        pump();
      });
    };

    const check = (img) => {
      if (seen.has(img)) return;
      const src = img.currentSrc || img.src;
      if (!src || /^(data|blob):/i.test(src) || /\.svg([?#]|$)/i.test(src)) return;
      if (!img.complete || !img.naturalWidth) {
        img.addEventListener('load', () => check(img), { once: true });
        return;
      }
      seen.add(img);
      const limit = img.closest('.glightbox-container') ? VIEWER_LIMIT : PAGE_LIMIT;
      const size = fitSize(img.naturalWidth, img.naturalHeight, limit);
      if (!size) return;
      queue.push({ img, src, size, key: `${src}|${size.width}x${size.height}` });
      pump();
    };

    const scan = (root) => {
      if (root.tagName === 'IMG') check(root);
      else if (root.querySelectorAll) root.querySelectorAll('img').forEach(check);
    };

    scan(document);
    new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => node.nodeType === 1 && scan(node)));
    }).observe(document.documentElement, { childList: true, subtree: true });
  })();

})()
