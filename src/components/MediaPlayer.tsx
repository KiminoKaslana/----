import React, { useRef, useEffect, useState } from 'react';
import { Modal, message, Spin } from 'antd';
import Artplayer from 'artplayer';
import { filesApi } from '../services/api';
import type { SubtitleTrack, FileItem, MediaState } from '../types';

//此导入方法非常重要！！！必须导入index.js文件，才能正确使用插件。此包的配置可能存在问题。
import artplayerPluginLibass from 'artplayer-plugin-libass/src/index.js';

interface MediaPlayerProps {
    visible: boolean;
    media: MediaState;
    availableFiles: FileItem[];  // 当前目录下的所有文件
    onClose: () => void;
}

const MediaPlayer: React.FC<MediaPlayerProps> = ({
    visible, media, availableFiles, onClose
}) => {
    const artRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<Artplayer | null>(null);
    const [isLoadingSubtitle, setIsLoadingSubtitle] = useState(false);
    const currentEpisodeRef = useRef<FileItem | null>(null);

    let subtitleTracks: SubtitleTrack[] = [];
    let episodeList: FileItem[] = [];

    let subtitlesControl: any;

    const GetSubtitles = async (fileItem: FileItem): Promise<void> => {
        if (subtitleTracks.length !== 0 && fileItem.name == media.file.name) {
            return; // 已经获取过字幕且文件未变更
        }

        // 获取视频文件的基础名称（不含扩展名）
        const videoBaseName = fileItem.name.split('.').slice(0, -1).join('.');
        // 常见字幕扩展名
        const subtitleExtensions = ['.srt', '.ass', '.ssa', '.vtt', '.sub'];

        // 查找同名字幕文件
        const existingSubtitles: SubtitleTrack[] = [];
        availableFiles.forEach((file, index) => {
            if (file.isDirectory) {
                return;
            }
            const fileBaseName = file.name.split('.').slice(0, -1).join('.');
            const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

            //console.log(`检查文件: ${file.name}, 基础名: ${fileBaseName}, 扩展名: ${fileExt}`);

            // 检查是否是以视频名开头的字幕文件
            if (fileBaseName.startsWith(videoBaseName) && subtitleExtensions.includes(fileExt)) {

                // 尝试从文件名中提取语言信息（例如: movie.chi.srt, movie.eng.srt）
                const nameParts = fileBaseName.replace(videoBaseName, '').split('.');
                const language = nameParts.find(part => part.length === 2 || part.length === 3) || 'unknown';

                existingSubtitles.push({
                    index: index,
                    language: language,
                    title: file.name.replace(/\.[^.]+$/, '').replace(videoBaseName, '').replace(/^\./, '') || language,
                    codec: fileExt.substring(1), // 移除点号
                    httpUrl: file.httpUrl,
                    filePath: file.path
                });
            }

        });

        // 如果找到同名字幕，直接使用
        if (existingSubtitles.length > 0) {
            subtitleTracks = existingSubtitles;
            console.log(`找到 ${subtitleTracks.length} 个同名字幕文件`);
            message.success(`找到 ${subtitleTracks.length} 个字幕文件`);
            return;
        }

        // 否则尝试从视频文件中提取字幕
        const needsSubtitleExtraction = /\.(mkv|mp4|avi)$/i.test(media.file.name);

        if (needsSubtitleExtraction) {
            setIsLoadingSubtitle(true);
            try {
                message.info('正在提取字幕，请稍候...');
                const response = await filesApi.getSubtitles(media.file.path);
                if (response.success && response.data && response.data.length > 0) {
                    subtitleTracks = response.data;
                    message.success(`已提取 ${subtitleTracks.length} 个字幕轨道`);
                } else {
                    message.info('未找到字幕轨道');
                }
            } catch (error) {
                console.error('字幕提取失败:', error);
                message.error('字幕提取失败，将使用普通播放');
            } finally {
                setIsLoadingSubtitle(false);
            }

        }
    }

    // 获取视频/音频文件列表作为选集
    const getEpisodes = () => {
        const videoExtensions = ['.mp4', '.mkv', '.avi', '.mov', '.wmv', '.flv', '.webm', '.m4v', '.rmvb'];
        const audioExtensions = ['.mp3', '.flac', '.wav', '.aac', '.m4a', '.ogg', '.wma'];
        const validExtensions = media.type === 'video' ? videoExtensions : audioExtensions;

        episodeList = availableFiles
            .filter(file => {
                if (file.isDirectory) return false;
                const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
                return validExtensions.includes(ext);
            })
            .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }));

        console.log('选集列表:', episodeList);
    };

    // 查找当前文件在选集中的索引
    const getCurrentEpisodeIndex = () => {
        return episodeList.findIndex(ep => ep.path === currentEpisodeRef.current?.path);
    };

    const initPlayer = async () => {
        // 初始化 Artplayer 配置
        let playerOptions: any = {
            container: artRef.current!,
            url: media.file.httpUrl,
            volume: 0.5,
            autoplay: true,
            pip: true,
            subtitle: {

            },
            setting: true,
            fullscreen: true,
            fullscreenWeb: true,
            playbackRate: true,
            aspectRatio: true,
            screenshot: true,
            controls: [],
            plugins: [
                artplayerPluginLibass({
                    //debug: true,
                    workerUrl: '/worker/subtitles-octopus-worker.js',
                    //workerUrl: 'https://unpkg.com/libass-wasm@4.1.0/dist/js/subtitles-octopus-worker.js',
                    wasmUrl: '/worker/subtitles-octopus-worker.wasm',
                    fallbackFont: '/font/MSYH.TTC', // 微软雅黑字体文件路径
                }),
            ],
        };

        await GetSubtitles(media.file);
        console.log('配置字幕:', subtitleTracks);

        let subtitleIcon = "<img src='/icon/字幕.svg' style='width: 24px; height: 24px;' alt='字幕' />";
        subtitlesControl = {
            name: 'video-subtitle',
            position: 'right',
            html: subtitleIcon,
            selector: [],
            onSelect: (item: any) => {
                if (item.html === '关闭字幕') {
                    player.subtitle.show = false;
                } else {
                    console.log('选择字幕轨道:', item);
                    player.subtitle.show = true;
                    player.subtitle.url = item.url;
                }
                return item.html;
            },
            updateItems: () => {
                let items = subtitleTracks.map(track => ({
                    html: track.title || track.language,
                    url: track.httpUrl,
                }));
                items.unshift({ html: '关闭字幕', url: '' }); // 添加关闭字幕选项
                subtitlesControl.selector = items;
            }
        }
        subtitlesControl.updateItems();
        playerOptions.controls.push(subtitlesControl);

        if (subtitleTracks.length > 0) {
            playerOptions.subtitle = {
                url: subtitleTracks[0].httpUrl, // 默认选择第一个字幕
            };
        }

        // 添加选集控件
        const episodeIcon = "<img src='/icon/播放列表.svg' style='width: 24px; height: 24px;' alt='选集' />";

        const episodeItems = episodeList.map((ep) => ({
            html: ep.name,
            url: ep.httpUrl,
            episode: ep,
        }));

        playerOptions.controls.push({
            name: 'video-episodes',
            position: 'right',
            html: episodeIcon,
            selector: episodeItems,
            onSelect: (item: any) => {
                console.log('选择选集:', item);
                if (item.episode && item.episode.path !== currentEpisodeRef.current?.path) {
                    loadPlayerData(item.episode);
                    message.success(`正在切换到：${item.episode.name}`);
                }
                return item.html;
            }
        });

        // 在播放按钮左侧添加上一集按钮
        playerOptions.controls.push({
            name: 'previous-episode',
            index: 1,
            position: 'left',
            html: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' width='22' height='22'><path d='M6 6h2v12H6V6zm3.5 6l8.5 6V6l-8.5 6z'/></svg>",
            tooltip: '上一集',
            click: () => {
                let currentIndex = getCurrentEpisodeIndex();
                if (currentIndex > 0) {
                    const prevEpisode = episodeList[currentIndex - 1];
                    loadPlayerData(prevEpisode);
                    message.success(`正在播放：${prevEpisode.name}`);
                } else {
                    message.info('已经是第一集了');
                }
            },
        });

        // 在播放按钮右侧添加下一集按钮
        playerOptions.controls.push({
            name: 'next-episode',
            index: 20,
            position: 'left',
            html: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' width='22' height='22'><path d='M16 18h2V6h-2v12zM6 18l8.5-6L6 6v12z'/></svg>",
            tooltip: '下一集',
            click: () => {
                let currentIndex = getCurrentEpisodeIndex();
                if (currentIndex < episodeList.length - 1) {
                    const nextEpisode = episodeList[currentIndex + 1];
                    loadPlayerData(nextEpisode);
                    message.success(`正在播放：${nextEpisode.name}`);
                } else {
                    message.info('已经是最后一集了');
                }
            },
        });

        const player = new Artplayer(playerOptions);

        playerRef.current = player;

        await loadPlayerData(media.file);
    };

    const loadPlayerData = async (fileItem: FileItem) => {
        await GetSubtitles(fileItem);

        if (!playerRef.current) {
            return;
        }

        currentEpisodeRef.current = fileItem;
        playerRef.current.url = fileItem.httpUrl;
        if (subtitleTracks.length > 0) {
            console.log('设置字幕轨道:', subtitleTracks[0]);
            playerRef.current.subtitle.url = subtitleTracks[0].httpUrl;
            subtitlesControl.updateItems();
        }

        console.log('加载播放数据:', fileItem);
    }

    useEffect(() => {
        if (!visible || !artRef.current || media.type === 'audio') return;

        getEpisodes();
        initPlayer();

        return () => {
            if (playerRef.current) {
                playerRef.current.destroy();
                playerRef.current = null;
            }
        };
    }, [visible, media, availableFiles]);

    const handleClose = () => {
        if (playerRef.current) {
            playerRef.current.destroy();
            playerRef.current = null;
        }
        onClose();
    };

    return (
        <Modal
            title={currentEpisodeRef.current ? currentEpisodeRef.current.name : '媒体播放器'}
            open={visible}
            onCancel={handleClose}
            footer={null}
            width={media.type === 'video' ? 1000 : 600}
            centered
            destroyOnHidden={true}
        >
            {media.type === 'video' ? (
                <div style={{ position: 'relative' }}>
                    {isLoadingSubtitle && (
                        <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            backgroundColor: 'rgba(0, 0, 0, 0.7)',
                            zIndex: 10,
                        }}>
                            <Spin size="large" tip="正在提取字幕..." />
                        </div>
                    )}
                    <div
                        ref={artRef}
                        style={{
                            width: '100%',
                            height: '500px',
                            backgroundColor: '#000'
                        }}
                    />
                </div>
            ) : (
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: '#000',
                    borderRadius: '8px',
                    overflow: 'hidden'
                }}>
                    <audio
                        controls
                        autoPlay
                        crossOrigin="anonymous"
                        style={{ width: '100%' }}
                    >
                        <source src={media.file.httpUrl} />
                        您的浏览器不支持音频播放。
                    </audio>
                </div>
            )}
        </Modal>
    );
};

export default MediaPlayer;
