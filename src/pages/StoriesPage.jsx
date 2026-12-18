import { useState } from 'react';
import { Film, MapPin, Quote, X } from 'lucide-react';
import AudioPlayer from '../components/AudioPlayer';
import HanoiMap from '../components/HanoiMap';
import ScrollReveal from '../components/ScrollReveal';
import { flagshipStory, communityStories } from '../data/stories';
import { assetUrl } from '../lib/assetUrl';

export default function StoriesPage() {
  const [selectedCommunity, setSelectedCommunity] = useState(null);
  const [videoPlaying, setVideoPlaying] = useState(false);

  const storyMapPlaces = flagshipStory.chapters.map((ch) => ({
    id: ch.id,
    name: ch.placeName,
    category: 'Góc Hà Nội',
    district: ch.time,
    coords: ch.coords,
    image: ch.image,
    shortStory: ch.title,
  }));

  return (
    <div className="bg-white text-[#1D1D1B]">
      {/* Longform Editorial Header */}
      <header className="border-b border-[#E6E6E3] bg-[#F7F7F5]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#BD2333]">
            Hà Nội qua từng nhịp thở | Longform
          </p>
          <h1 className="font-serif-editorial text-3xl sm:text-5xl font-semibold mt-3 leading-tight">
            {flagshipStory.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#666660] leading-relaxed">
            {flagshipStory.subtitle}
          </p>
          <p className="mt-6 text-xs text-[#666660]">
            {flagshipStory.author} | {flagshipStory.publishedAt} | {flagshipStory.readTime}
          </p>
        </div>
      </header>

      {/* Longform Body (max-w-3xl) */}
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        {/* Field Audio Player (NEVER autoplays) */}
        <AudioPlayer tracks={flagshipStory.audioTracks} />

        {/* Chapters */}
        {flagshipStory.chapters.map((chapter) => (
          <ScrollReveal
            key={chapter.id}
            as="section"
            className="space-y-5 pt-4 border-t border-[#E6E6E3]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#BD2333]">
                {chapter.label}
              </span>
              <span className="inline-flex items-center gap-1 text-[#666660]">
                <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                {chapter.placeName}
              </span>
            </div>

            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold leading-snug">
              {chapter.title}
            </h2>

            <div className="space-y-4 text-base text-[#1D1D1B] leading-[1.8]">
              {chapter.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <figure className="pt-2">
              <div className="aspect-[16/10] overflow-hidden rounded bg-[#F7F7F5]">
                <img
                  src={assetUrl(chapter.image)}
                  alt={chapter.imageCaption}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover saturate-[0.94]"
                />
              </div>
              <figcaption className="mt-2 text-xs text-[#666660]">
                {chapter.imageCaption}
              </figcaption>
            </figure>
          </ScrollReveal>
        ))}

        {/* Short Video Frame */}
        <section className="pt-6 border-t border-[#E6E6E3]">
          <div className="rounded border border-[#E6E6E3] bg-[#1D1D1B] text-white overflow-hidden">
            <div className="relative aspect-[16/9] overflow-hidden">
              <img
                src={assetUrl(flagshipStory.videoClip.poster)}
                alt={flagshipStory.videoClip.title}
                loading="lazy"
                decoding="async"
                className={`w-full h-full object-cover saturate-[0.94] transition-transform duration-[4000ms] ${
                  videoPlaying ? 'scale-105 opacity-90' : 'opacity-75'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-between p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded bg-black/60">
                    <Film className="w-3.5 h-3.5" strokeWidth={1.5} /> Video ngắn (
                    {flagshipStory.videoClip.duration})
                  </span>
                  <button
                    type="button"
                    onClick={() => setVideoPlaying((v) => !v)}
                    className="px-4 py-1.5 rounded bg-[#BD2333] hover:bg-[#9E1C2A] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {videoPlaying ? 'Tạm dừng' : 'Phát thử khung hình'}
                  </button>
                </div>
                <div>
                  <h3 className="font-serif-editorial text-xl font-semibold">
                    {flagshipStory.videoClip.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/80 mt-1">
                    {flagshipStory.videoClip.caption}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mini Map at End of Story (Lazy-mounted with IntersectionObserver) */}
        <section className="pt-6 border-t border-[#E6E6E3] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-editorial text-xl font-semibold">
              Bản đồ các điểm xuất hiện trong bài
            </h3>
            <span className="text-xs text-[#666660]">{storyMapPlaces.length} điểm dừng</span>
          </div>
          <HanoiMap
            places={storyMapPlaces}
            mode="story"
            lazy={true}
            heightClass="h-[320px]"
          />
        </section>
      </article>

      {/* Community Section: Hà Nội trong mắt tôi */}
      <section id="cong-dong" className="bg-[#F7F7F5] border-t border-[#E6E6E3] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <p className="font-accent-script text-lg text-[#BD2333]">
              Góc chia sẻ cộng đồng
            </p>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold mt-1">
              Hà Nội Trong Mắt Tôi
            </h2>
            <p className="mt-2 text-sm text-[#666660] leading-relaxed">
              Mỗi người có một Hà Nội riêng — từ quán chè đầu ngõ đến bậc thềm đá nhìn ra mặt hồ
              buổi tan tầm.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {communityStories.map((story) => (
              <article key={story.id} className="group bg-white border border-[#E6E6E3] rounded-md overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="aspect-[16/10] overflow-hidden bg-[#F7F7F5]">
                    <img
                      src={assetUrl(story.image)}
                      alt={story.placeName}
                      className="w-full h-full object-cover saturate-[0.94] group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-[11px] uppercase tracking-wider text-[#666660]">
                      <span className="text-[#BD2333] font-semibold">{story.tag}</span> |{' '}
                      {story.readTime}
                    </p>
                    <h3 className="font-serif-editorial text-xl font-semibold mt-1.5 leading-snug">
                      {story.placeName}
                    </h3>
                    <p className="mt-2 text-sm text-[#666660] leading-relaxed">{story.excerpt}</p>
                  </div>
                </div>
                <div className="px-5 py-3.5 border-t border-[#E6E6E3] flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1D1D1B]">{story.author}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedCommunity(story)}
                    className="font-semibold text-[#BD2333] hover:underline cursor-pointer"
                  >
                    Đọc trọn vẹn →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Modal for Full Community Story */}
      {selectedCommunity && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSelectedCommunity(null)}
        >
          <div
            className="max-w-xl w-full rounded-md bg-white border border-[#E6E6E3] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] bg-[#F7F7F5]">
              <img
                src={assetUrl(selectedCommunity.image)}
                alt={selectedCommunity.placeName}
                className="w-full h-full object-cover saturate-[0.94]"
              />
              <button
                type="button"
                onClick={() => setSelectedCommunity(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded bg-white border border-[#E6E6E3] text-[#1D1D1B] flex items-center justify-center cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#BD2333]">
                {selectedCommunity.tag} | {selectedCommunity.location}
              </p>
              <h3 className="font-serif-editorial text-2xl font-semibold">
                {selectedCommunity.placeName}
              </h3>
              <p className="text-sm sm:text-base text-[#1D1D1B] leading-relaxed">
                {selectedCommunity.fullStory}
              </p>
              <div className="p-3.5 rounded bg-[#F7F7F5] border border-[#E6E6E3] flex gap-2.5 text-xs text-[#666660]">
                <Quote className="w-4 h-4 text-[#BD2333] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <span className="font-semibold text-[#1D1D1B]">Lý do giới thiệu: </span>
                  {selectedCommunity.reason}
                </div>
              </div>
              <p className="text-xs text-[#666660] text-right">
                Chia sẻ bởi <strong className="text-[#1D1D1B]">{selectedCommunity.author}</strong>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
