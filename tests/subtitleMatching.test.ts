import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prioritizeSubtitleMatches, scoreSubtitleMatch, SUBTITLE_MATCH_THRESHOLD } from '../src/utils/subtitleMatching.ts';
import type { SubtitleTrack } from '../src/types';

const video = '[Group A] A Certain Scientific Railgun - 03 [1080p][HEVC][AAC].mkv';

test('matches title and episode despite different groups, formatting and release metadata', () => {
    assert.ok(scoreSubtitleMatch(video, '[Group B] A_Certain_Scientific_Railgun [03][CHS].ass') >= SUBTITLE_MATCH_THRESHOLD);
    assert.ok(scoreSubtitleMatch('[汉化组] 某科学的超电磁炮 第03话 [1080p].mp4', '[另一组] 某科学的超电磁炮 - 03 简体.ass') >= SUBTITLE_MATCH_THRESHOLD);
});

test('rejects conflicting episodes and seasons', () => {
    assert.equal(scoreSubtitleMatch(video, '[Group A] A Certain Scientific Railgun - 04.ass'), 0);
    assert.equal(scoreSubtitleMatch('[Group] Show S01E03.mkv', '[Group] Show S02E03.ass'), 0);
    assert.equal(scoreSubtitleMatch('[Group] Show 第1季 第03集.mkv', '[Group] Show 第2季 第03话.ass'), 0);
});

test('does not recommend an unrelated title sharing a group and episode', () => {
    assert.equal(scoreSubtitleMatch(video, '[Group A] Completely Different Series - 03.ass'), 0);
});

test('tolerates minor title spelling differences', () => {
    assert.ok(scoreSubtitleMatch(video, '[Group B] A Certain Scientific Railgn - 03.ass') >= SUBTITLE_MATCH_THRESHOLD);
});

test('ignores resolution and codec numbers while handling revision suffixes', () => {
    assert.ok(scoreSubtitleMatch('[Group] Show - 03v2 [720p][x264][10bit].mkv', '[Other] Show [03][1080p][x265].ass') >= SUBTITLE_MATCH_THRESHOLD);
});

test('handles SxxExx and explicit episode labels with underscore separators', () => {
    assert.ok(scoreSubtitleMatch('[Group]_Show_S01E03_1080p.mkv', '[Other] Show EP03.ass') >= SUBTITLE_MATCH_THRESHOLD);
});

test('preserves numbers in titles and distinguishes special episodes', () => {
    assert.ok(scoreSubtitleMatch('[Group] 86 - 03.mkv', '[Other] 86 [03].ass') >= SUBTITLE_MATCH_THRESHOLD);
    assert.ok(scoreSubtitleMatch('[Group] Show SP01.mkv', '[Other] Show SP01.ass') >= SUBTITLE_MATCH_THRESHOLD);
    assert.equal(scoreSubtitleMatch('[Group] Show - 01.mkv', '[Group] Show SP01.ass'), 0);
});

test('supports movie titles while leaving missing episode information below the threshold', () => {
    assert.ok(scoreSubtitleMatch('[Group] A Silent Voice [1080p].mkv', '[Other] A Silent Voice.chs.ass') >= SUBTITLE_MATCH_THRESHOLD);
    assert.ok(scoreSubtitleMatch(video, '[Group A] A Certain Scientific Railgun.ass') < SUBTITLE_MATCH_THRESHOLD);
    assert.equal(scoreSubtitleMatch('[Group] [1080p].mkv', '[Group] [CHS].ass'), 0);
});

function track(name: string): SubtitleTrack {
    return { index: 0, title: name, filePath: `/subtitles/${name}`, httpUrl: `/${name}`, language: 'unknown', codec: 'ass' };
}

test('promotes the best qualifying candidate and leaves other entries in their original order', () => {
    const unrelated = track('[Group A] Other Series - 03.ass');
    const otherGroup = track('[Group B] A Certain Scientific Railgun - 03.ass');
    const sameGroup = track('[Group A] A Certain Scientific Railgun - 03.chs.ass');
    const wrongEpisode = track('[Group A] A Certain Scientific Railgun - 04.ass');
    const original = [unrelated, otherGroup, wrongEpisode, sameGroup];
    assert.deepEqual(prioritizeSubtitleMatches(video, original), [sameGroup, unrelated, otherGroup, wrongEpisode]);
    assert.deepEqual(original, [unrelated, otherGroup, wrongEpisode, sameGroup]);
});

test('retains original order below the threshold and breaks equal scores by original order', () => {
    const unrelated = track('[Group] Other - 03.ass');
    const first = track('[Group B] A Certain Scientific Railgun - 03.chs.ass');
    const second = track('[Group C] A Certain Scientific Railgun - 03.cht.ass');
    assert.deepEqual(prioritizeSubtitleMatches(video, [unrelated, first, second]), [first, unrelated, second]);
    assert.equal(prioritizeSubtitleMatches(video, [unrelated, track('[Group A] A Certain Scientific Railgun - 04.ass')])[0], unrelated);
    assert.deepEqual(prioritizeSubtitleMatches(video, []), []);
});
