/** Text of the video section (DemoVideo.svelte). Titles come from `src/lib/video/videos.json`. */
export const en = {
	eyebrow: 'VIDEO',
	recorded: 'Recorded on',
	play: 'Play the video',
	youtube: 'The video is hosted on YouTube. Nothing loads from YouTube until you press play.',
	transcript: 'Read the transcript'
};

export const ja: typeof en = {
	eyebrow: '動画',
	recorded: '撮影日',
	play: '動画を再生する',
	youtube: '動画はYouTubeで配信しています。再生ボタンを押すまで、YouTubeへの通信は発生しません。',
	transcript: '動画の文字起こしを読む'
};
