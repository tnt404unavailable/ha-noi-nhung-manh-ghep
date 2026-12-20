import { usePostsContext } from '../context/PostsContext';
import { assetUrl } from '../lib/assetUrl';

const FALLBACK_IMAGE = assetUrl('/images/stock/hanoi-old-quarter.webp');

export function publishedPostToPlace(post) {
  return {
    id: post.id,
    slug: post.id,
    name: post.placeName || post.headline,
    headline: post.headline || post.placeName,
    category: post.category || 'Tâm sự Hà Nội',
    district: post.address || 'Hà Nội',
    address: post.address || 'Hà Nội',
    spaceOrPrice: post.author ? `Cộng đồng | ${post.author}` : 'Đóng góp cộng đồng',
    coords:
      typeof post.lat === 'number' && typeof post.lng === 'number'
        ? [post.lat, post.lng]
        : null,
    date: post.createdAt || 'Mới xuất bản',
    readTime: '3 phút đọc',
    bestTime: 'Tùy thời điểm trong ngày',
    image: assetUrl(post.mediaUrl) || FALLBACK_IMAGE,
    shortStory: post.sapo || post.story.slice(0, 160),
    fullNote: post.story,
    author: post.author,
    commentCount: post.commentCount || 0,
    isCommunityPublished: true,
  };
}

export function usePublishedPosts() {
  return usePostsContext();
}
