# Local_AI 工作站

界面在 DSH 插件里：打开 DSH，左侧「工作站」图标。命令行用法不变。规格见 `docs/AI工作站构建.md`。

```powershell
cd D:\Local_AI\workstation
npm run comic -- doctor
npm run check:boundaries
```

`npm test` 会先跑 `check:boundaries`（core 不依赖 ui/plugin、ui 不碰 Node、ui 对 core 只允许类型导入、全仓不引用 next / react-dom）。
