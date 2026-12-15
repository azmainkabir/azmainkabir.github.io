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
    let elementPos = select(el).offsetTop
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
  window.addEventListener('load', () => {
    if (window.location.hash) {
      if (select(window.location.hash)) {
        scrollto(window.location.hash)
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

    const getContactLines = () => {
      const contactItems = select('#contact .info > div', true).map((item) => {
        const label = getTerminalText('h4', '', item).replace(/:$/, '');
        const value = getTerminalText('p', '', item);
        return label && value ? `${label}: ${value}` : value;
      }).filter(Boolean);
      const socials = select('#hero .social-links a', true).map((link) => link.getAttribute('aria-label')).filter(Boolean);

      return [
        ...contactItems,
        socials.length ? `Profiles: ${socials.join(', ')}` : '',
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

      const moreButton = select('#portfolio-more');
      if (moreButton && moreButton.getAttribute('aria-expanded') !== 'true' && !moreButton.classList.contains('d-none')) {
        moreButton.click();
      }
    }

    const getTestimonialsLines = () => {
      const testimonials = select('#testimonials .testimonial-item', true).map((item) => {
        const name = getTerminalText('h3', '', item);
        const role = getTerminalText('h5', '', item) || getTerminalText('h4', '', item);
        const quote = getTerminalText('p', '', item);
        return [name, role ? `(${role})` : '', quote ? `- ${quote}` : ''].filter(Boolean).join(' ');
      }).filter(Boolean);

      return testimonials.length ? testimonials : ['No testimonials found.'];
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
        testimonials: getTestimonialsLines,
        contact: getContactLines
      };

      return sectionReaders[section.id] || (() => getGenericSectionLines(section));
    }

    const getTerminalFiles = () => {
      const files = {};

      const addFile = (name, reader, route, hidden = false) => {
        const fileName = slugTerminalName(name);
        if (!fileName || files[fileName]) return;
        files[fileName] = { reader, route, hidden };
      }

      select('main > section[id]', true).forEach((section) => {
        addFile(section.id, getSectionReader(section), `#${section.id}`);
        if (section.id === 'portfolio') {
          addFile('projects', getPortfolioLines, '#portfolio');
        }
      });

      const resumeGroups = getResumeGroups();
      const groupedResumeAliases = {};

      Object.entries(resumeGroups).forEach(([title, items]) => {
        const slug = slugTerminalName(title);
        const firstWord = slug.split('-')[0];
        const reader = () => items;

        if (firstWord && firstWord !== slug) {
          addFile(slug, reader, '#resume', true);
          groupedResumeAliases[firstWord] = groupedResumeAliases[firstWord] || [];
          groupedResumeAliases[firstWord].push({ title, items });
        } else {
          addFile(slug, reader, '#resume');
        }
      });

      Object.entries(groupedResumeAliases).forEach(([alias, groups]) => {
        addFile(alias, () => groups.flatMap((group) => group.items), '#resume');
      });

      return files;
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

    const getTerminalExternalLinks = () => select('#hero .social-links a', true).reduce((links, link) => {
      const label = slugTerminalName(link.getAttribute('aria-label') || link.className);
      if (label && link.href) {
        links[label] = link.href;
      }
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
      const file = getTerminalFiles()[slugTerminalName(fileName)];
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
        row.append(key, ` ${keyValue[2]}`);
      } else {
        row.textContent = text;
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

      if (getTerminalFileNames(true).includes(command)) {
        return readTerminalFile(command);
      }

      switch (command) {
        case 'help':
        case 'man':
          return terminalHelp();

        case 'clear':
          return getDefaultTerminalLines();

        case 'ls':
          if (currentTerminalPath === '~/resume') {
            return Object.keys(getResumeGroups());
          }

          if (currentTerminalPath === '~/projects' || currentTerminalPath === '~/portfolio') {
            return Object.entries(getPortfolioProjects()).map(([name, item]) => `${name.padEnd(20)} ${getTerminalText('h4', '', item)}`);
          }

          if (currentTerminalPath === '~/contact') {
            return getContactLines().map((line) => line.split(':')[0]);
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
          const file = (args[0] || '').toLowerCase();
          return readTerminalFile(file) || [`cat: ${args[0] || ''}: no such portfolio file`, `try: cat ${getTerminalFileNames().join(' | cat ')}`];
        }

        case 'grep': {
          const term = (args[0] || '').toLowerCase();
          const file = (args[1] || '').toLowerCase();
          const filesToSearch = readTerminalFile(file) ? [file] : getTerminalFileNames();
          const matches = [];

          if (!term) return ['usage: grep <term> [file]'];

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
          const target = (args[0] || '~').toLowerCase();
          const routes = getTerminalRoutes();

          if (!routes[target]) {
            return [`cd: ${args[0] || ''}: no such section`, `try: cd ${getTerminalFileNames().slice(0, 6).join(', cd ')}`];
          }

          currentTerminalPath = target === '~' || target === 'home' || target === '..' ? '~' : `~/${target}`;
          syncTerminalPrompt();
          if (target === 'projects' || target === 'portfolio') showAllPortfolioItems();
          scrollTerminalTo(routes[target]);
          return [`navigating to ${target === '~' || target === '..' ? 'home' : target}`];
        }

        case 'open': {
          const target = (args[0] || '').toLowerCase();
          const links = getTerminalExternalLinks();
          const routes = getTerminalRoutes();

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

        default:
          return [
            `${command}: command not found`,
            getTerminalTryLine()
          ];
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
      const files = getTerminalFileNames();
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
        terminalSuggestHint.textContent = terminalFineInput.matches ? 'Enter to run · Tab to complete · ↑ history' : 'Tap one, or type help';
      } else if (suggestion) {
        const [best, ...others] = suggestion.matches;
        const also = others.length ? ` · also ${others.slice(0, 4).join(', ')}${others.length > 4 ? '…' : ''}` : '';
        terminalSuggestHint.textContent = `${terminalFineInput.matches ? 'Tab ⇥' : 'Suggestion:'} ${best}${also}`;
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
        terminalBar.title = terminalDocked ? 'Drag to move' : '';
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
          if (nextState === 'closed') resetTerminalSession();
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
          if (isExpanded) keepTerminalInView();
        }, 460);
      });

      terminalWindow.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          shutTerminal('minimized');
        }
      });

      // ---- Dragging (mouse, pen and touch via pointer events); only while floating
      const startTerminalDrag = (event) => {
        if (!terminalDocked || terminalAnim || (event.pointerType === 'mouse' && event.button !== 0)) return;
        if (event.target.closest('.tech-light')) return; // the traffic lights stay clickable
        const handle = event.currentTarget;
        const startX = event.clientX;
        const startY = event.clientY;
        const start = clampDockPos(terminalDockPos || defaultDockPos());
        let moved = false;

        const onMove = (moveEvent) => {
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;
          if (!moved) {
            if (Math.hypot(dx, dy) < 5) return; // small wobble = still a click/tap
            moved = true;
            terminalDock.classList.add('is-dragging');
          }
          terminalDockPos = clampDockPos({ right: start.right - dx, bottom: start.bottom - dy });
          placeDock();
        };

        const onEnd = () => {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onEnd);
          handle.removeEventListener('pointercancel', onEnd);
          terminalDock.classList.remove('is-dragging');
        };

        if (handle.setPointerCapture) handle.setPointerCapture(event.pointerId);
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onEnd);
        handle.addEventListener('pointercancel', onEnd);
      };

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
  const resumeToggle = select('#resume-toggle');
  if (resumeContent && resumeToggle) {
    const resumeToggleText = resumeToggle.querySelector('.resume-toggle-text');
    const zipperTrack = resumeToggle.querySelector('.zipper-track');
    const resumeZipperWrap = select('.resume-zipper-wrap');
    const resumeAction = select('#resume-action');
    const resumeActionText = resumeAction ? resumeAction.querySelector('.resume-action-text') : null;
    const resumeSection = select('#resume');
    const resumeList = resumeContent.querySelector('.resume-list');
    let resumeBalanceColumns = [];
    let resumeSectionGroups = [];
    let resumeProgress = 0;
    let isDraggingResume = false;
    let didDragResume = false;
    let resumeStartY = 0;
    let resumeScrollFrame = null;
    let previousRootOverflowAnchor = '';
    let previousBodyOverflowAnchor = '';

    const clampResumeProgress = (value) => Math.min(Math.max(value, 0), 1);

    const resumeCollapsedHeight = () => {
      const collapsedHeight = getComputedStyle(resumeContent).getPropertyValue('--resume-collapsed-height');
      return parseFloat(collapsedHeight) || 780;
    }

    const resumeExpandedHeight = () => resumeContent.scrollHeight;

    const refreshResumeAos = () => {
      if (typeof AOS !== 'undefined') {
        requestAnimationFrame(() => AOS.refresh());
      }
    }

    const canShowSideZipper = () => true;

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
      const maxPageScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
      return Math.min(Math.max(scrollTop, 0), maxPageScroll);
    }

    const setResumeDragScroll = (scrollTop) => {
      const targetScroll = clampPageScroll(scrollTop);

      window.scrollTo({
        top: targetScroll,
        behavior: 'auto'
      });
      updateResumeZipperVisibility();

      if (resumeScrollFrame) {
        cancelAnimationFrame(resumeScrollFrame);
      }

      resumeScrollFrame = requestAnimationFrame(() => {
        if (isDraggingResume) {
          window.scrollTo({
            top: clampPageScroll(targetScroll),
            behavior: 'auto'
          });
          updateResumeZipperVisibility();
        }

        resumeScrollFrame = null;
      });
    }

    const disableResumeScrollAnchoring = () => {
      previousRootOverflowAnchor = document.documentElement.style.overflowAnchor;
      previousBodyOverflowAnchor = document.body.style.overflowAnchor;
      document.documentElement.style.overflowAnchor = 'none';
      document.body.style.overflowAnchor = 'none';
    }

    const restoreResumeScrollAnchoring = () => {
      document.documentElement.style.overflowAnchor = previousRootOverflowAnchor;
      document.body.style.overflowAnchor = previousBodyOverflowAnchor;
    }

    const scrollResumeWithProgress = (expandedHeight) => {
      if (!resumeSection || !isDraggingResume || !didDragResume) return;

      const resumeTop = resumeSection.offsetTop;
      const maxResumeScroll = Math.max(expandedHeight - (window.innerHeight * 0.72), 0);
      const targetScroll = resumeTop + (maxResumeScroll * resumeProgress);

      setResumeDragScroll(Math.max(resumeTop, targetScroll));
    }

    const applyResumeProgress = (progress, shouldRefresh = false, shouldScrollWithDrag = false) => {
      resumeProgress = clampResumeProgress(progress);

      const collapsedHeight = resumeCollapsedHeight();
      const expandedHeight = resumeExpandedHeight();
      const currentHeight = collapsedHeight + ((expandedHeight - collapsedHeight) * resumeProgress);
      const trackTravel = zipperTrack ? Math.max(zipperTrack.clientHeight - 33, 0) : 0;
      const trackFill = zipperTrack ? Math.max(zipperTrack.clientHeight - 16, 0) : 0;

      resumeContent.style.setProperty('--resume-expanded-height', `${expandedHeight}px`);
      resumeContent.style.setProperty('--resume-current-height', `${currentHeight}px`);
      resumeContent.style.setProperty('--resume-fade-opacity', resumeProgress >= 0.999 ? '0' : '1');
      resumeContent.style.setProperty('--resume-drag-layout-height', `${expandedHeight}px`);
      resumeContent.style.setProperty('--resume-drag-clip-bottom', `${Math.max(expandedHeight - currentHeight, 0)}px`);
      resumeToggle.style.setProperty('--zipper-progress', resumeProgress);
      resumeToggle.style.setProperty('--zipper-progress-fill', `${trackFill * resumeProgress}px`);
      resumeToggle.style.setProperty('--zipper-pull-offset', `${trackTravel * resumeProgress}px`);
      resumeToggle.style.setProperty('--zipper-pull-rotation', `${resumeProgress * 180}deg`);
      resumeToggle.style.setProperty('--zipper-spread', `${5 + (resumeProgress * 8)}px`);
      resumeToggle.style.setProperty('--zipper-open-opacity', `${0.36 + (resumeProgress * 0.64)}`);
      resumeToggle.style.setProperty('--zipper-closed-opacity', `${0.98 - (resumeProgress * 0.08)}`);

      resumeContent.classList.toggle('resume-collapsed', resumeProgress <= 0.001);
      resumeContent.classList.toggle('resume-expanded', resumeProgress >= 0.999);
      resumeToggle.setAttribute('aria-expanded', resumeProgress > 0.001 ? 'true' : 'false');
      resumeToggle.setAttribute('aria-valuenow', Math.round(resumeProgress * 100));
      resumeToggle.setAttribute('aria-valuetext', resumeProgress >= 0.999 ? 'Full resume visible' : `${Math.round(resumeProgress * 100)} percent of resume visible`);

      if (resumeAction) {
        resumeAction.setAttribute('aria-expanded', resumeProgress >= 0.999 ? 'true' : 'false');
      }

      if (resumeToggleText) {
        resumeToggleText.textContent = isDraggingResume
          ? `${Math.round(resumeProgress * 100)}%`
          : resumeProgress >= 0.999 ? 'Open' : 'Reveal';
      }

      if (resumeActionText) {
        resumeActionText.textContent = resumeProgress >= 0.999 ? 'Show resume preview' : 'See full resume';
      }

      if (shouldRefresh) {
        refreshResumeAos();
      }

      if (shouldScrollWithDrag) {
        scrollResumeWithProgress(expandedHeight);
      }
    }

    const progressFromPointer = (event) => {
      if (!zipperTrack) return resumeProgress;

      const trackRect = zipperTrack.getBoundingClientRect();
      return clampResumeProgress((event.clientY - trackRect.top) / trackRect.height);
    }

    const collapseResumeWithScroll = () => {
      applyResumeProgress(0, true);

      if (resumeSection && window.scrollY > resumeSection.offsetTop) {
        scrollto('#resume');
      }
    }

    const setResumeZipperVisibility = (isVisible) => {
      if (!resumeZipperWrap) return;
      const shouldShow = isVisible && canShowSideZipper();
      resumeZipperWrap.classList.toggle('is-visible', shouldShow);
      resumeToggle.tabIndex = shouldShow ? 0 : -1;
      resumeToggle.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
    }

    const updateResumeZipperClip = (sectionRect) => {
      if (!resumeZipperWrap) return false;

      const zipperRect = resumeZipperWrap.getBoundingClientRect();
      const clipTop = Math.max(sectionRect.top - zipperRect.top, 0);
      const clipBottom = Math.max(zipperRect.bottom - sectionRect.bottom, 0);
      const isIntersectingResume = sectionRect.bottom > zipperRect.top && sectionRect.top < zipperRect.bottom;

      resumeZipperWrap.style.setProperty('--zipper-clip-top', `${clipTop}px`);
      resumeZipperWrap.style.setProperty('--zipper-clip-bottom', `${clipBottom}px`);

      return isIntersectingResume;
    }

    const updateResumeZipperVisibility = () => {
      if (!resumeSection) return;

      const sectionRect = resumeSection.getBoundingClientRect();
      const isIntersectingZipper = updateResumeZipperClip(sectionRect);

      if (isDraggingResume) {
        setResumeZipperVisibility(true);
        return;
      }

      setResumeZipperVisibility(isIntersectingZipper);
    }

    resumeToggle.addEventListener('pointerdown', (event) => {
      if (!zipperTrack) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      event.preventDefault();
      isDraggingResume = true;
      didDragResume = false;
      resumeStartY = event.clientY;
      resumeToggle.setPointerCapture(event.pointerId);
      resumeToggle.classList.add('is-dragging');
      resumeContent.classList.add('resume-dragging');
      document.body.classList.add('resume-zipper-dragging');
      if (window.getSelection) {
        window.getSelection().removeAllRanges();
      }
      disableResumeScrollAnchoring();
      setResumeZipperVisibility(true);
    });

    resumeToggle.addEventListener('pointermove', (event) => {
      if (!isDraggingResume) return;

      event.preventDefault();
      if (Math.abs(event.clientY - resumeStartY) > 4) {
        didDragResume = true;
      }

      if (didDragResume) {
        applyResumeProgress(progressFromPointer(event), false, true);
      }
    });

    const finishResumeDrag = (event) => {
      if (!isDraggingResume) return;

      isDraggingResume = false;
      resumeToggle.classList.remove('is-dragging');
      resumeContent.classList.remove('resume-dragging');
      document.body.classList.remove('resume-zipper-dragging');
      restoreResumeScrollAnchoring();
      if (resumeScrollFrame) {
        cancelAnimationFrame(resumeScrollFrame);
        resumeScrollFrame = null;
      }
      if (resumeToggleText) {
        resumeToggleText.textContent = resumeProgress >= 0.999 ? 'Open' : 'Reveal';
      }
      updateResumeZipperVisibility();
      refreshResumeAos();

      if (resumeToggle.hasPointerCapture(event.pointerId)) {
        resumeToggle.releasePointerCapture(event.pointerId);
      }

    }

    resumeToggle.addEventListener('pointerup', finishResumeDrag);
    resumeToggle.addEventListener('pointercancel', finishResumeDrag);
    resumeToggle.addEventListener('dragstart', (event) => event.preventDefault());

    if (resumeAction) {
      resumeAction.addEventListener('click', () => {
        if (resumeProgress >= 0.999) {
          collapseResumeWithScroll();
        } else {
          applyResumeProgress(1, true);
        }
      });
    }

    resumeToggle.addEventListener('keydown', (event) => {
      const step = 0.1;

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        applyResumeProgress(resumeProgress + step, true);
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        applyResumeProgress(resumeProgress - step, true);
      }

      if (event.key === 'Home') {
        event.preventDefault();
        collapseResumeWithScroll();
      }

      if (event.key === 'End') {
        event.preventDefault();
        applyResumeProgress(1, true);
      }
    });

    window.addEventListener('resize', () => {
      balanceResumeSections();
      applyResumeProgress(resumeProgress);
      updateResumeZipperVisibility();
    });

    if (resumeSection) {
      window.addEventListener('load', () => {
        balanceResumeSections();
        applyResumeProgress(resumeProgress);
        updateResumeZipperVisibility();
      });
      window.addEventListener('scroll', updateResumeZipperVisibility);
      updateResumeZipperVisibility();
    }

    buildResumeSectionGroups();
    balanceResumeSections();
    applyResumeProgress(0);
  }

  /**
   * Hero type effect
   */
  const typed = select('.typed')
  if (typed) {
    let typed_strings = typed.getAttribute('data-typed-items')
    typed_strings = typed_strings.split(',')
    new Typed('.typed', {
      strings: typed_strings,
      loop: true,
      typeSpeed: 100,
      backSpeed: 50,
      backDelay: 2000
    });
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
  window.addEventListener('load', () => {
    let portfolioContainer = select('.portfolio-container');
    if (portfolioContainer) {
      let portfolioIsotope = new Isotope(portfolioContainer, {
        itemSelector: '.portfolio-item',
        layoutMode: 'fitRows'
      });

      let portfolioFilters = select('#portfolio-flters li', true);
      let portfolioItems = select('.portfolio-item', true);
      let portfolioMoreButton = select('#portfolio-more');
      let portfolioMoreText = select('.portfolio-more-text');
      const portfolioPreviewLimit = 3;
      let portfolioExpanded = false;
      let activePortfolioFilter = '*';

      const matchesPortfolioFilter = (item, filter) => {
        return filter === '*' || item.matches(filter);
      }

      const matchingPortfolioItems = () => {
        return portfolioItems.filter((item) => matchesPortfolioFilter(item, activePortfolioFilter));
      }

      const updatePortfolioMoreButton = () => {
        if (!portfolioMoreButton || !portfolioMoreText) return;

        const hiddenCount = Math.max(matchingPortfolioItems().length - portfolioPreviewLimit, 0);
        const hasMoreItems = hiddenCount > 0;

        portfolioMoreButton.classList.toggle('d-none', !hasMoreItems);
        portfolioMoreButton.setAttribute('aria-expanded', portfolioExpanded ? 'true' : 'false');
        portfolioMoreText.textContent = portfolioExpanded ? 'Show fewer projects' : `See ${hiddenCount} more project${hiddenCount === 1 ? '' : 's'}`;

        let icon = portfolioMoreButton.querySelector('i');
        if (icon) {
          icon.classList.toggle('bi-chevron-down', !portfolioExpanded);
          icon.classList.toggle('bi-chevron-up', portfolioExpanded);
        }
      }

      const arrangePortfolio = () => {
        let visibleCount = 0;
        portfolioIsotope.arrange({
          filter: function(itemElem) {
            const item = itemElem || this;
            if (!matchesPortfolioFilter(item, activePortfolioFilter)) return false;

            visibleCount += 1;
            return portfolioExpanded || visibleCount <= portfolioPreviewLimit;
          }
        });

        updatePortfolioMoreButton();
      }

      portfolioIsotope.on('arrangeComplete', function() {
        AOS.refresh()
      });

      on('click', '#portfolio-flters li', function(e) {
        e.preventDefault();
        portfolioFilters.forEach(function(el) {
          el.classList.remove('filter-active');
        });
        this.classList.add('filter-active');

        activePortfolioFilter = this.getAttribute('data-filter');
        portfolioExpanded = false;
        arrangePortfolio();
      }, true);

      if (portfolioMoreButton) {
        portfolioMoreButton.addEventListener('click', function() {
          portfolioExpanded = !portfolioExpanded;
          arrangePortfolio();
        });
      }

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
   * Testimonials slider
   */
  new Swiper('.testimonials-slider', {
    speed: 600,
    loop: true,
    autoplay: {
      delay: 5000,
      disableOnInteraction: false
    },
    slidesPerView: 'auto',
    pagination: {
      el: '.swiper-pagination',
      type: 'bullets',
      clickable: true
    }
  });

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

})()
