import type { SubtitleTrack } from '../types';

export const SUBTITLE_MATCH_THRESHOLD = 80;

interface ReleaseName {
    title: string;
    group: string;
    episode?: number;
    season?: number;
    episodeType: string;
}

// 分辨率、编码、来源和字幕语言不参与片名匹配。
const metadataPattern = /\b(?:\d{3,4}p|\d{3,4}x\d{3,4}|[xh][ ._-]?26[45]|hevc|avc|av1|hi10p|\d+bit|aac|flac|dts|opus|b[dr]rip|blu[ ._-]?ray|web[ ._-]?(?:dl|rip)|hdtv|bd|dvd|chs|cht|sc|tc|gb|big5|zh|zh[ ._-]?(?:cn|tw)|chi|eng|jpn|utf[ ._-]?8)\b|简体|繁体|简中|繁中|简繁|双语|中字|中文字幕/gi;

function parseReleaseName(filename: string): ReleaseName {
    let name = filename.replace(/\.[^.]+$/, '').normalize('NFKC').toLowerCase()
        .replace(/[【「『]/g, '[').replace(/[】」』]/g, ']').replace(/_/g, ' ');
    const groupMatch = name.match(/^\s*\[([^\]]+)\]/);
    const group = groupMatch?.[1].replace(/[^\p{L}\p{N}]/gu, '') || '';
    if (groupMatch) name = name.slice(groupMatch[0].length);

    name = name.replace(/\[([^\]]*)\]|\(([^)]*)\)/g, (_, square: string, round: string) => {
        const content = square ?? round;
        // 方括号中的章节号和片名仍需参与匹配，校验码则忽略。
        if (/^[a-f\d]{8}$/i.test(content.trim())) return ' ';
        return ` ${content.replace(metadataPattern, ' ')} `;
    }).replace(metadataPattern, ' ');

    const seasonMatch = name.match(/\bs(?:eason)?[ ._-]*(\d{1,2})(?=e\d|\b)/i)
        || name.match(/第\s*(\d{1,2})\s*季/);
    const season = seasonMatch ? Number(seasonMatch[1]) : undefined;
    let episode: number | undefined;
    let episodeType = 'episode';
    let titleEnd = name.length;

    const explicitEpisode = name.match(/\bs(\d{1,2})e(\d{1,3})(?:v\d+)?\b/)
        || name.match(/\b(episode|ep|e|sp|ova|oad|ncop|nced)[ ._-]*(\d{1,3})(?:v\d+)?\b/)
        || name.match(/(第)\s*(\d{1,3})\s*[集话話章]/);
    if (explicitEpisode) {
        episode = Number(explicitEpisode[2]);
        episodeType = /^(sp|ova|oad|ncop|nced)$/.test(explicitEpisode[1])
            ? explicitEpisode[1] : 'episode';
        titleEnd = explicitEpisode.index!;
    } else {
        // 使用最后一个独立数字，避免将《86》等片名中的数字当成章节号。
        const episodeMatches = [...name.matchAll(/(?:^|[\s._-])(\d{1,3})(?:v\d+)?(?=$|[\s._-])/g)];
        const lastEpisode = episodeMatches[episodeMatches.length - 1];
        if (lastEpisode) {
            episode = Number(lastEpisode[1]);
            titleEnd = lastEpisode.index!;
        }
    }

    const title = name.slice(0, titleEnd)
        .replace(/\bs(?:eason)?[ ._-]*\d{1,2}\b|第\s*\d{1,2}\s*季/g, ' ')
        .replace(/[^\p{L}\p{N}]/gu, '');
    return { title, group, episode, season, episodeType };
}

function titleSimilarity(first: string, second: string): number {
    if (!first || !second) return 0;
    if (first === second) return 1;
    if (first.length < 2 || second.length < 2) return 0;

    const pairs = new Map<string, number>();
    for (let i = 0; i < first.length - 1; i++) {
        const pair = first.slice(i, i + 2);
        pairs.set(pair, (pairs.get(pair) || 0) + 1);
    }
    let overlap = 0;
    for (let i = 0; i < second.length - 1; i++) {
        const pair = second.slice(i, i + 2);
        const count = pairs.get(pair) || 0;
        if (count > 0) {
            overlap++;
            pairs.set(pair, count - 1);
        }
    }
    return 2 * overlap / (first.length + second.length - 2);
}

export function scoreSubtitleMatch(videoName: string, subtitleName: string): number {
    const video = parseReleaseName(videoName);
    const subtitle = parseReleaseName(subtitleName);
    if (video.season !== undefined && subtitle.season !== undefined && video.season !== subtitle.season) return 0;
    if (video.episode !== undefined && subtitle.episode !== undefined
        && (video.episode !== subtitle.episode || video.episodeType !== subtitle.episodeType)) return 0;

    const similarity = titleSimilarity(video.title, subtitle.title);
    // 仅章节号或汉化组相同不足以推荐字幕。
    if (similarity < 0.75) return 0;
    const hasEpisode = video.episode !== undefined || subtitle.episode !== undefined;
    const episodeScore = hasEpisode && video.episode !== undefined && subtitle.episode !== undefined ? 25 : 0;
    const groupScore = video.group && video.group === subtitle.group ? 5 : 0;
    return Math.round(similarity * (hasEpisode ? 70 : 95) + episodeScore + groupScore);
}

export function prioritizeSubtitleMatches(videoName: string, tracks: SubtitleTrack[]): SubtitleTrack[] {
    let bestIndex = -1;
    let bestScore = SUBTITLE_MATCH_THRESHOLD - 1;
    tracks.forEach((track, index) => {
        const filename = track.filePath.split(/[\\/]/).pop() || track.title;
        const score = scoreSubtitleMatch(videoName, filename);
        if (score > bestScore) {
            bestIndex = index;
            bestScore = score;
        }
    });
    if (bestIndex <= 0) return tracks;
    // 只置顶达标的最佳候选，其他字幕保留原来的顺序。
    return [tracks[bestIndex], ...tracks.slice(0, bestIndex), ...tracks.slice(bestIndex + 1)];
}
