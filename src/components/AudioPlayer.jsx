import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';
import { assetUrl } from '../lib/assetUrl';

export default function AudioPlayer({ tracks = [] }) {
  const audioRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const currentTrack = tracks[currentIndex];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
  }, [currentIndex]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    setCurrentTime(audio.currentTime);
    setDuration(audio.duration);
    setProgress((audio.currentTime / audio.duration) * 100);
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
  };

  const formatTime = (sec) => {
    if (!sec || Number.isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (!currentTrack) return null;

  return (
    <div className="rounded border border-[#E6E6E3] bg-[#F7F7F5] p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D1D1B]">
          <Volume2 className="w-4 h-4 text-[#BD2333]" strokeWidth={1.5} />
          <span>Âm thanh hiện trường</span>
        </div>
        <span className="text-[11px] text-[#666660]">Không tự động phát</span>
      </div>

      <audio
        ref={audioRef}
        src={assetUrl(currentTrack.src)}
        autoPlay={false}
        preload="none"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={togglePlay}
          className="w-10 h-10 rounded-full border border-[#1D1D1B] bg-[#1D1D1B] hover:bg-[#BD2333] hover:border-[#BD2333] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          aria-label={isPlaying ? 'Tạm dừng âm thanh' : 'Phát âm thanh'}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <Play className="w-4 h-4 ml-0.5" strokeWidth={1.5} />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <p className="font-serif-editorial font-semibold text-base text-[#1D1D1B] truncate">
            {currentTrack.title}
          </p>
          <p className="text-xs text-[#666660] mt-0.5">{currentTrack.context}</p>

          <div className="mt-3 flex items-center gap-3">
            <div
              onClick={handleSeek}
              className="flex-1 h-1.5 bg-[#E6E6E3] rounded-full overflow-hidden cursor-pointer"
              role="slider"
              aria-label="Thanh tiến trình âm thanh"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-[#BD2333] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs tabular-nums text-[#666660]">
              {formatTime(currentTime)} / {duration ? formatTime(duration) : currentTrack.duration}
            </span>
          </div>
        </div>
      </div>

      {tracks.length > 1 && (
        <div className="mt-4 pt-3 border-t border-[#E6E6E3] flex flex-wrap gap-2">
          {tracks.map((track, idx) => (
            <button
              key={track.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`text-xs px-3 py-1 rounded border transition-colors cursor-pointer ${
                idx === currentIndex
                  ? 'bg-[#1D1D1B] text-white border-[#1D1D1B]'
                  : 'bg-white text-[#1D1D1B] border-[#E6E6E3] hover:border-[#1D1D1B]'
              }`}
            >
              {idx + 1}. {track.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
