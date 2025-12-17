export const getYouTubeEmbedUrl = (searchQuery: string): string => {
  // Convert search query to a format for YouTube iframe
  const encodedQuery = encodeURIComponent(searchQuery);
  // Using YouTube search embedded URL
  return `https://www.youtube.com/results?search_query=${encodedQuery}`;
};

export const getYouTubeVideoId = (url: string): string | null => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

// For direct video ID (if we had actual video IDs)
export const getYouTubeEmbedId = (videoId: string): string => {
  return videoId;
};
