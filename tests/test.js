import { webkit } from 'playwright'; // webkit = 真实 Safari 内核

(async () => {
  // 启动 Safari，关闭无头模式 = 你能看见窗口 + 手动操作
  const browser = await webkit.launch({
    headless: false,    // 必须：显示浏览器窗口
    slowMo: 0,          // 无延迟
  });

  const page = await browser.newPage();
  
  // 打开你的视频页面
  await page.goto('http://localhost:3000'); // 改成你的地址

  // 关键：这里一直等待，不关闭浏览器
  // 你可以随便手动操作：点播放、调试、看控制台、看网络请求
  await page.waitForTimeout(9999999);
})();