const mod = await import(
  'file:///C:/Users/95166/.dsh/profiles/desktop/node_modules/@tencent-connect/qqbot-connector/dist/esm/index.js'
);

const ac = new AbortController();
setTimeout(() => ac.abort(), 20000);

mod.startQrConnect(
  {
    onQrDisplayed: (url) => console.log('拿到二维码 URL:', String(url).slice(0, 100)),
    onQrExpired: () => console.log('二维码过期'),
    onSuccess: () => console.log('扫码成功'),
    onFailure: (error) => {
      console.log('失败:', error?.message);
      console.log('code:', error?.code, '| address:', error?.address, '| port:', error?.port, '| errno:', error?.errno);
      console.log('cause:', error?.cause?.code, error?.cause?.address, error?.cause?.port);
    },
  },
  { displayQrCodeToConsole: false, signal: ac.signal },
);

await new Promise((r) => setTimeout(r, 22000));
console.log('结束');
