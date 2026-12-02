const video = document.getElementById('mainVideo');
const fallback = document.getElementById('videoFallback');

function activarFallback() {
  fallback.style.display = 'flex';
}

video.addEventListener('error', activarFallback);
video.addEventListener('loadeddata', () => {
  fallback.style.display = 'none';
});

setTimeout(() => {
  if (!video.currentSrc || video.networkState === 3) activarFallback();
}, 1200);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    window.close();
  }
});
