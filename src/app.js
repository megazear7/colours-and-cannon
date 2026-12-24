import { ArrowLeft, ArrowRight, BookOpen, Bookmark, BookmarkCheck,
  ChevronLeft, ChevronRight, LayoutGrid, List, Menu, Swords, X, createIcons } from 'lucide'
import { chapters } from './rules.js'
import { reference } from './reference.js'
import { createBattleApp } from './battle/ui.js'
import { loadSession } from './battle/session.js'
import { slideReplace } from './ui/widgets.js'
import './style.css'

const main = document.querySelector('main')
const panel = document.querySelector('dialog')
const message = document.querySelector('#message')
const icons = { ArrowLeft, ArrowRight, BookOpen, Bookmark, BookmarkCheck,
  ChevronLeft, ChevronRight, LayoutGrid, List, Menu, Swords, X }

const icon = name => `<i data-lucide="${name}"></i>`
const drawIcons = () => createIcons({ icons, attrs: { 'aria-hidden': 'true' } })
const number = chapter => String(chapters.indexOf(chapter) + 1).padStart(2, '0')
const picture = chapter => `<div class="picture" aria-hidden="true"><span class="plate ${chapter.id}"></span></div>`

// Keep device-specific preferences optional, including in restricted browsing modes.
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('cc.' + key)) ?? fallback }
  catch { return fallback }
}

function save(key, value) {
  try { localStorage.setItem('cc.' + key, JSON.stringify(value)) }
  catch { notify('Storage is unavailable. Changes will last for this visit only.') }
}

let timeout
function notify(text) {
  message.textContent = text
  clearTimeout(timeout)
  timeout = setTimeout(() => { message.textContent = '' }, 2600)
}

const stored = read('bookmarks', [])
const bookmarks = new Set(Array.isArray(stored) ? stored : [])
let layout = read('layout', 'grid') === 'list' ? 'list' : 'grid'
let current
let battleApp
let battleRoot

function home() {
  return `
    <section class="hero">
      <div class="wrap">
        <div class="kicker"><span aria-hidden="true">★</span> Field manual</div>
        <h1>Rules <em>of</em> Play</h1>
        <p>A guide to Napoleonic and Civil War tabletop battles with 15 mm miniatures.</p>
        <div class="actions">
          <a class="primary" href="#armies">Start reading ${icon('arrow-right')}</a>
          <button class="secondary" data-panel="reference" aria-haspopup="dialog">${icon('list')} Quick reference</button>
        </div>
      </div>
    </section>
    <section class="wrap catalogue" aria-labelledby="chapters-title">
      <div class="section-title">
        <h2 id="chapters-title">Chapters</h2>
        <span class="rule"></span>
        <div class="switch" role="group" aria-label="Chapter layout">
          <button data-layout="grid" aria-label="Grid view" aria-pressed="${layout === 'grid'}" title="Grid view">${icon('layout-grid')}</button>
          <button data-layout="list" aria-label="List view" aria-pressed="${layout === 'list'}" title="List view">${icon('list')}</button>
        </div>
      </div>
      <ol class="chapters ${layout}">
        ${chapters.map(c => `
          <li>
            <a class="card" id="${c.id}" href="#${c.id}">
              <div class="chapter-no">Chapter ${number(c)}</div>
              <h3>${c.title}</h3>
              <p>${c.summary}</p>
              ${icon('arrow-right')}
              ${picture(c)}
            </a>
          </li>`).join('')}
      </ol>
      <aside class="companion">
        ${icon('swords')}
        <p><strong>Battle companion</strong>
          Build armies, track the battle clock and resolve unit actions at the table. The rulebook remains available offline.</p>
        <p><a class="primary" href="#battle">Start a battle ${icon('arrow-right')}</a></p>
      </aside>
    </section>`
}

function chapterLinks(selected, sidebar = false) {
  return chapters.map(c => `
    <a class="chapter-link" ${sidebar && c !== selected ? `id="${c.id}"` : ''} href="#${c.id}" ${c === selected ? 'aria-current="page"' : ''}>
      <span>${number(c)}</span>${c.title}
    </a>`).join('')
}

function bookmarkButton(c) {
  const saved = bookmarks.has(c.id)
  return `<button class="bookmark" data-save="${c.id}" aria-pressed="${saved}" aria-label="${saved ? 'Bookmarked' : 'Bookmark'} chapter">
    ${icon(saved ? 'bookmark-check' : 'bookmark')} ${saved ? 'Bookmarked' : 'Bookmark'}
  </button>`
}

function reader(c) {
  const index = chapters.indexOf(c)
  const prev = chapters[index - 1]
  const next = chapters[index + 1]
  return `
    <div class="wrap reader">
      <nav class="sidebar" aria-label="Chapter navigation">
        <a class="return" href="#rulebook">${icon('arrow-left')} All chapters</a>
        ${chapterLinks(c, true)}
        <button class="secondary" data-panel="reference" aria-haspopup="dialog">${icon('list')} Quick reference</button>
      </nav>
      <article id="${c.id}">
        <div class="tools">
          <button data-panel="contents" class="contents" aria-haspopup="dialog">${icon('list')} Chapters</button>
          <a class="return" href="#rulebook">${icon('book-open')} Rulebook</a>
          ${bookmarkButton(c)}
        </div>
        <div class="article-title">
          <div class="chapter-no">Chapter ${number(c)}</div>
          <h1>${c.title}</h1>
          ${picture(c)}
        </div>
        <div class="prose">${c.body}</div>
        <nav class="paging" aria-label="Read in order">
          <a href="#${prev?.id ?? 'rulebook'}">${icon('chevron-left')}<span><small>Previous</small>${prev?.title ?? 'Chapters'}</span></a>
          <a href="#${next?.id ?? 'rulebook'}"><span><small>${next ? 'Next' : 'Return to'}</small>${next?.title ?? 'Chapters'}</span>${icon('chevron-right')}</a>
        </nav>
      </article>
    </div>`
}

function showPanel(name) {
  let title, body
  if (name === 'reference') {
    title = 'Quick reference'
    body = reference.map(([id, label, text]) => `
      <a class="reminder" href="#${id}">
        <h3>${label} ${icon('arrow-right')}</h3><p>${text}</p>
      </a>`).join('')
  } else if (name === 'bookmarks') {
    title = 'Bookmarks'
    const saved = chapters.filter(c => bookmarks.has(c.id))
    body = saved.length ? saved.map(c => `
      <div class="saved">
        <a href="#${c.id}">${picture(c)}<div><span class="chapter-no">Chapter ${number(c)}</span><h3>${c.title}</h3></div></a>
        <button data-save="${c.id}" aria-label="Remove ${c.title} bookmark">${icon('x')}</button>
      </div>`).join('') : `
      <div class="empty">${icon('bookmark')}
        <h3>No bookmarks yet</h3>
        <p>Open a chapter and tap Bookmark to keep it here on this device.</p>
        <a href="#rulebook" class="primary">Browse chapters ${icon('arrow-right')}</a>
      </div>`
  } else {
    title = name === 'contents' ? 'Chapters' : 'Field manual'
    body = `<a class="menu-item" href="#rulebook">${icon('book-open')} All chapters</a>
      <button class="menu-item" data-panel="bookmarks">${icon('bookmark')} Bookmarks</button>
      <button class="menu-item" data-panel="reference">${icon('list')} Quick reference</button>
      <nav aria-label="Chapters">${chapterLinks(current)}</nav>`
  }
  panel.innerHTML = `<div class="panel-heading"><h2 id="panel-title">${title}</h2>
    <button aria-label="Close" data-close autofocus>${icon('x')}</button></div><div class="panel-body">${body}</div>`
  drawIcons()
  // One dialog only. Switching panels replaces this dialog; it never opens a second one.
  if (!panel.open) panel.showModal()
  panel.querySelector('[data-close]').focus({preventScroll:true})
  panel.scrollTop = 0
}

function inBattle() {
  return location.hash === '#battle' || location.hash.startsWith('#battle/') || location.hash === '#battles'
}

let lastHash = location.hash
let renderDirection = 'forward'

async function render() {
  if (panel.open) panel.close()
  const contribute = document.getElementById('contribute')
  const battleButton = document.querySelector('.battle')
  if (inBattle()) {
    current = undefined
    document.title = location.hash === '#battles' ? 'Your battles · Colours & Cannon' : 'Battle · Colours & Cannon'
    contribute.hidden = true
    contribute.open = false
    main.innerHTML = '<div id="battle-root"></div>'
    battleRoot = document.getElementById('battle-root')
    battleApp = createBattleApp({
      root: battleRoot,
      notify,
      onExit: () => {
        history.pushState(null, '', '#rulebook')
        render()
      },
    })
    if (location.hash === '#battles') await battleApp.showBattles()
    else await battleApp.showHome()
    document.getElementById('rulebook-link').setAttribute('aria-current', 'location')
    document.getElementById('battles-link')?.setAttribute('aria-current', location.hash === '#battles' ? 'page' : 'location')
    battleButton?.setAttribute('aria-current', 'page')
    drawIcons()
    lastHash = location.hash
    return
  }
  current = chapters.find(c => '#' + c.id === location.hash)
  document.title = (current?.title ?? 'Rules of Play') + ' · Colours & Cannon'
  contribute.hidden = Boolean(current)
  if (current) contribute.open = false
  const html = current ? reader(current) : home()
  await slideReplace(main, html, renderDirection)
  document.getElementById('rulebook-link').setAttribute('aria-current', current ? 'location' : 'page')
  document.getElementById('battles-link')?.removeAttribute('aria-current')
  battleButton?.removeAttribute('aria-current')
  drawIcons()
  lastHash = location.hash
}

function toggleBookmark(id) {
  if (bookmarks.has(id)) bookmarks.delete(id)
  else bookmarks.add(id)
  save('bookmarks', [...bookmarks])
  if (current) document.querySelector('.bookmark').outerHTML = bookmarkButton(current)
  if (panel.open) showPanel('bookmarks')
  else {
    drawIcons()
    document.querySelector('.bookmark').focus({ preventScroll: true })
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (button?.dataset.panel) showPanel(button.dataset.panel)
  else if (button?.dataset.save) toggleBookmark(button.dataset.save)
  else if (button?.dataset.layout) {
    layout = button.dataset.layout
    save('layout', layout)
    document.querySelector('.chapters').className = 'chapters ' + layout
    document.querySelectorAll('[data-layout]').forEach(b => b.setAttribute('aria-pressed', b === button))
  } else if (button?.hasAttribute('data-close') || event.target === panel) panel.close()

  const link = event.target.closest('a')
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (panel.open) panel.close()
  if (link.origin !== location.origin || link.pathname !== '/' || !link.hash) return
  event.preventDefault()
  if (!['#top', '#content', location.hash].includes(link.hash)) {
    history.replaceState({ y: window.scrollY }, '')
    history.pushState(null, '', link.hash)
    renderDirection = chapterIndex(link.hash) < chapterIndex(lastHash) ? 'back' : 'forward'
    render().then(() => {
      main.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
    return
  }
  main.focus({ preventScroll: true })
  window.scrollTo(0, 0)
})

// Save a reader's place when following cross-references or returning to the index.
history.scrollRestoration = 'manual'
window.addEventListener('popstate', event => {
  renderDirection = 'back'
  render().then(() => {
    main.focus({ preventScroll: true })
    window.scrollTo(0, event.state?.y ?? 0)
  })
})

function chapterIndex(hash) {
  if (!hash || hash === '#rulebook' || hash === '#top') return -1
  const index = chapters.findIndex(chapter => '#' + chapter.id === hash)
  return index
}
render()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => notify('Offline reading is unavailable.'))
}
