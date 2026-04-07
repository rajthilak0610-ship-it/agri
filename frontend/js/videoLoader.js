async function loadVideo() {
  try {
    const res = await fetch("/api/get-video");
    const data = await res.json();
    const video = document.getElementById("heroVideo");
    if (!video) return;

    if (data && data.videoPath) {
      video.src = data.videoPath;
      video.load();
      return;
    }

    if (typeof window.showImageFallback === "function") {
      window.showImageFallback();
    }
  } catch (_error) {
    if (typeof window.showImageFallback === "function") {
      window.showImageFallback();
    }
  }
}

loadVideo();

