declare module 'artplayer-plugin-libass/src/index.js' {
  import type Artplayer from 'artplayer';
  
  export interface LibassPluginOptions {
    // 根据插件的实际配置项添加类型
    fallbackFont?: string;
    availableFonts?: Record<string, string>;
    workerUrl?: string;
    [key: string]: any;
  }
  
  function artplayerPluginLibass(options: LibassPluginOptions): (art: Artplayer) => void;
  
  export default artplayerPluginLibass;
}
