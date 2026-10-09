import React, { useRef, useEffect, useState } from 'react';
import { Modal, message, Spin, Drawer, List, Button, Space } from 'antd';
import { UnorderedListOutlined, SubnodeOutlined } from '@ant-design/icons';
import Artplayer from 'artplayer';
import { filesApi } from '../services/api';
import { prioritizeSubtitleMatches } from '../utils/subtitleMatching';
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

    // 使用状态管理字幕和选集列表
    const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrack[]>([]);
    const [episodeList, setEpisodeList] = useState<FileItem[]>([]);

    // 使用 ref 保存最新的选集列表和当前选中的集，用于 Artplayer 控件中的回调闭包
    const episodeListRef = useRef<FileItem[]>([]);
    const currentEpisodeRef = useRef<FileItem | null>(null);

    // “关闭字幕”的假字幕轨道，用于列表渲染
    const offSubtitleTrack: SubtitleTrack = {
        index: -1,
        language: 'off',
        title: '关闭字幕',
        codec: '',
        httpUrl: '',
        filePath: '',
    };

    // 控制抽屉显示
    const [showEpisodeDrawer, setShowEpisodeDrawer] = useState(false);
    const [showSubtitleDrawer, setShowSubtitleDrawer] = useState(false);
    const [currentSubtitle, setCurrentSubtitle] = useState<SubtitleTrack | null>(null);
    const [currentEpisode, setCurrentEpisode] = useState<FileItem | null>(null);

    // 同步 state 到 ref，避免 Artplayer 内部回调拿到旧的闭包值
    useEffect(() => {
        episodeListRef.current = episodeList;
    }, [episodeList]);

    useEffect(() => {
        currentEpisodeRef.current = currentEpisode;
    }, [currentEpisode]);

    const getSubtitles = async (fileItem: FileItem): Promise<SubtitleTrack[]> => {
        // 获取视频文件的基础名称（不含扩展名）
        const videoBaseName = fileItem.name.split('.').slice(0, -1).join('.');
        // 常见字幕扩展名
        const subtitleExtensions = ['.srt', '.ass', '.ssa', '.vtt', '.sub'];

        // 按后缀收集全部字幕，同名字幕用于自动加载，其余字幕供手动选择
        const existingSubtitles: SubtitleTrack[] = [];
        const manualSubtitles: SubtitleTrack[] = [];
        availableFiles.forEach((file, index) => {
            if (file.isDirectory) {
                return;
            }
            const fileBaseName = file.name.split('.').slice(0, -1).join('.');
            const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

            if (!subtitleExtensions.includes(fileExt)) {
                return;
            }

            const isMatched = !!videoBaseName && fileBaseName.startsWith(videoBaseName);
            // 尝试从文件名中提取语言信息（例如: movie.chi.srt, movie.eng.srt）
            const nameParts = (isMatched ? fileBaseName.slice(videoBaseName.length) : fileBaseName).split('.');
            const language = nameParts.find(part => part.length === 2 || part.length === 3) || 'unknown';
            const track: SubtitleTrack = {
                index,
                language,
                title: isMatched
                    ? fileBaseName.slice(videoBaseName.length).replace(/^\./, '') || file.name
                    : file.name,
                codec: fileExt.substring(1), // 移除点号
                httpUrl: file.httpUrl,
                filePath: file.path,
            };

            (isMatched ? existingSubtitles : manualSubtitles).push(track);
        });

        const rankedManualSubtitles = prioritizeSubtitleMatches(fileItem.name, manualSubtitles);
        setSubtitleTracks([...existingSubtitles, ...rankedManualSubtitles]);

        // 如果找到同名字幕,直接使用
        if (existingSubtitles.length > 0) {
            console.log(`找到 ${existingSubtitles.length} 个同名字幕文件`);
            message.success(`找到 ${existingSubtitles.length} 个字幕文件`);
            return existingSubtitles;
        }

        // 否则尝试从视频文件中提取字幕
        const needsSubtitleExtraction = /\.(mkv|mp4|avi)$/i.test(fileItem.name);

        if (needsSubtitleExtraction) {
            setIsLoadingSubtitle(true);
            try {
                message.info('正在提取字幕，请稍候...');
                const response = await filesApi.getSubtitles(fileItem.path);
                if (response.success && response.data && response.data.length > 0) {
                    const tracks = response.data as SubtitleTrack[];
                    setSubtitleTracks(prioritizeSubtitleMatches(fileItem.name, [...tracks, ...manualSubtitles]));
                    message.success(`已提取 ${tracks.length} 个字幕轨道`);
                    return tracks;
                } else {
                    message.info('未找到字幕轨道');
                    return [];
                }
            } catch (error) {
                console.error('字幕提取失败:', error);
                message.error('字幕提取失败，将使用普通播放');
            } finally {
                setIsLoadingSubtitle(false);
            }
        }

        // 未匹配或提取到字幕时不自动加载，仍保留手动可选的字幕列表
        return [];
    }

    // 获取视频/音频文件列表作为选集
    const getEpisodes = () => {
        const videoExtensions = ['.mp4', '.mkv', '.avi', '.mov', '.wmv', '.flv', '.webm', '.m4v', '.rmvb'];
        const audioExtensions = ['.mp3', '.flac', '.wav', '.aac', '.m4a', '.ogg', '.wma'];
        const validExtensions = media.type === 'video' ? videoExtensions : audioExtensions;

        const episodes = availableFiles
            .filter(file => {
                if (file.isDirectory) return false;
                const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
                return validExtensions.includes(ext);
            })
            .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }));

        setEpisodeList(episodes);
        console.log('选集列表:', episodes);
    };

    // 查找当前文件在选集中的索引
    const getCurrentEpisodeIndex = () => {
        const episodes = episodeListRef.current;
        const current = currentEpisodeRef.current;
        return episodes.findIndex(ep => ep.path === current?.path);
    };

    // 选择字幕
    const handleSelectSubtitle = (subtitle: SubtitleTrack) => {
        if (!playerRef.current) return;

        // httpUrl 为空时，表示“关闭字幕”的假轨道
        if (subtitle.httpUrl) {
            playerRef.current.subtitle.show = true;
            playerRef.current.subtitle.url = subtitle.httpUrl;
            setCurrentSubtitle(subtitle);
            message.success(`已切换字幕：${subtitle.title || subtitle.language}`);
        } else {
            playerRef.current.subtitle.show = false;
            setCurrentSubtitle(null);
            message.info('已关闭字幕');
        }
        setShowSubtitleDrawer(false);
    };

    // 选择选集
    const handleSelectEpisode = (episode: FileItem) => {
        if (episode.path !== currentEpisode?.path) {
            loadPlayerData(episode);
            message.success(`正在切换到：${episode.name}`);
            setShowEpisodeDrawer(false);
        }
    };

    const initPlayer = async () => {
        // 初始化 Artplayer 配置
        let playerOptions: any = {
            container: artRef.current!,
            url: media.file.httpUrl,
            volume: 0.5,
            autoplay: true,
            pip: true,
            subtitle: {},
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

        setCurrentEpisode(media.file);

        // 之所以需要在初始化时给Option设置字幕，
        // 是因为如果在播放器已经创建完成后设置的字幕无法激活libass
        const tracks = await getSubtitles(media.file);
        console.log('配置字幕:', tracks);
        // 如果有字幕，默认加载第一个
        if (tracks.length > 0) {
            console.log('设置字幕轨道:', tracks[0]);
            playerOptions.subtitle = {
                url: tracks[0].httpUrl,
            };
            setCurrentSubtitle(tracks[0]);
        } else {
            setCurrentSubtitle(null);
        }

        // 在播放按钮左侧添加上一集按钮
        playerOptions.controls.push({
            name: 'previous-episode',
            index: 1,
            position: 'left',
            html: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' width='22' height='22'><path d='M6 6h2v12H6V6zm3.5 6l8.5 6V6l-8.5 6z'/></svg>",
            tooltip: '上一集',
            click: () => {
                const currentIndex = getCurrentEpisodeIndex();
                console.log('当前集索引:', currentIndex);
                if (currentIndex > 0) {
                    const prevEpisode = episodeListRef.current[currentIndex - 1];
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
                const currentIndex = getCurrentEpisodeIndex();
                if (currentIndex < episodeListRef.current.length - 1) {
                    const nextEpisode = episodeListRef.current[currentIndex + 1];
                    loadPlayerData(nextEpisode);
                    message.success(`正在播放：${nextEpisode.name}`);
                } else {
                    message.info('已经是最后一集了');
                }
            },
        });

        const player = new Artplayer(playerOptions);
        playerRef.current = player;
    };

    const loadPlayerData = async (fileItem: FileItem) => {
        if (!playerRef.current) {
            return;
        }

        const tracks = await getSubtitles(fileItem);

        setCurrentEpisode(fileItem);
        playerRef.current.url = fileItem.httpUrl;

        // 如果有字幕，默认加载第一个（使用本次调用返回的 tracks，避免依赖异步 state）
        if (tracks.length > 0) {
            console.log('设置字幕轨道:', tracks[0]);
            playerRef.current.subtitle.url = tracks[0].httpUrl;
            playerRef.current.subtitle.show = true;
            setCurrentSubtitle(tracks[0]);
        } else {
            playerRef.current.subtitle.show = false;
            setCurrentSubtitle(null);
        }

        console.log('加载播放数据:', fileItem);
    };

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
        <>
            <Modal
                title={
                    currentEpisode
                        ? (episodeList.find(ep => ep.path === currentEpisode?.path)?.name || media.file.name)
                        : '媒体播放器'
                }
                open={visible}
                onCancel={handleClose}
                footer={null}
                width={media.type === 'video' ? 1000 : 600}
                centered
                destroyOnHidden={true}
            >
                <Space orientation="vertical" style={{ width: '100%' }} size="middle">
                    {/* 控制按钮 */}
                    <Space>
                        <Button
                            icon={<UnorderedListOutlined />}
                            onClick={() => setShowEpisodeDrawer(true)}
                        >
                            选集列表 ({episodeList.length})
                        </Button>
                        <Button
                            icon={<SubnodeOutlined />}
                            onClick={() => setShowSubtitleDrawer(true)}
                        >
                            字幕列表 ({subtitleTracks.length})
                        </Button>
                    </Space>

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
                </Space>
            </Modal>

            {/* 选集列表抽屉 */}
            <Drawer
                title="选集列表"
                placement="right"
                onClose={() => setShowEpisodeDrawer(false)}
                open={showEpisodeDrawer}
                size={400}
            >
                <List
                    dataSource={episodeList}
                    renderItem={(episode) => (
                        <List.Item
                            onClick={() => handleSelectEpisode(episode)}
                            style={{
                                cursor: 'pointer',
                                backgroundColor: episode.path === currentEpisode?.path ? '#e6f7ff' : 'transparent',
                                padding: '12px',
                                borderRadius: '4px',
                                marginBottom: '4px',
                            }}
                        >
                            <List.Item.Meta
                                title={
                                    <span
                                        style={{
                                            color: episode.path === currentEpisode?.path ? '#1890ff' : 'inherit',
                                            fontWeight: episode.path === currentEpisode?.path ? 'bold' : 'normal',
                                        }}
                                    >
                                        {episode.name}
                                    </span>
                                }
                            />
                        </List.Item>
                    )}
                />
            </Drawer>

            {/* 字幕列表抽屉 */}
            <Drawer
                title="字幕列表"
                placement="right"
                onClose={() => setShowSubtitleDrawer(false)}
                open={showSubtitleDrawer}
                size={400}
            >
                <List
                    dataSource={[offSubtitleTrack, ...subtitleTracks]}
                    renderItem={(subtitle) => {
                        const isActive = subtitle.httpUrl
                            ? subtitle.httpUrl === currentSubtitle?.httpUrl
                            : currentSubtitle === null;
                        return (
                            <List.Item
                                onClick={() => handleSelectSubtitle(subtitle)}
                                style={{
                                    cursor: 'pointer',
                                    backgroundColor: isActive ? '#e6f7ff' : 'transparent',
                                    padding: '12px',
                                    borderRadius: '4px',
                                    marginBottom: '4px',
                                }}
                            >
                                <List.Item.Meta
                                    title={
                                        <span
                                            style={{
                                                color: isActive ? '#1890ff' : 'inherit',
                                                fontWeight: isActive ? 'bold' : 'normal',
                                            }}
                                        >
                                            {subtitle.title || subtitle.language || '关闭字幕'}
                                        </span>
                                    }
                                    description={subtitle.httpUrl ? `格式: ${subtitle.codec}` : '不显示字幕'}
                                />
                            </List.Item>
                        );
                    }}
                />
            </Drawer>
        </>
    );
};

export default MediaPlayer;
