import React, { useEffect, useState } from "react";
import { getAutoVideoPath } from "../utils/videoLoader";

export default function AutoMedia({
  className = "",
  imageSrc,
  videoSrc,
  alt = "media",
  videoClassName = "",
  imageClassName = "",
}) {
  const [resolvedVideo, setResolvedVideo] = useState(videoSrc || null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    let active = true;
    if (videoSrc) {
      setResolvedVideo(videoSrc);
      return () => {
        active = false;
      };
    }

    getAutoVideoPath()
      .then((path) => {
        if (active) setResolvedVideo(path || null);
      })
      .catch(() => {
        if (active) setResolvedVideo(null);
      });

    return () => {
      active = false;
    };
  }, [videoSrc]);

  if (resolvedVideo && !videoFailed) {
    return (
      <video
        className={videoClassName || className}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
        onError={() => setVideoFailed(true)}
      >
        <source src={resolvedVideo} type="video/mp4" />
      </video>
    );
  }

  if (imageSrc) {
    return <img src={imageSrc} alt={alt} className={imageClassName || className} />;
  }

  return <div className={className} aria-hidden="true" />;
}

