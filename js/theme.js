// Sets day or night before the page is drawn, so night mode never flashes white.
try { if (localStorage.getItem('night') === '1') document.documentElement.classList.add('night'); } catch {}
