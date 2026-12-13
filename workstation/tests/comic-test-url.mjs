// These smoke tests only open the editor. Pick a real project without modifying it.
export async function comicTestUrl(request) {
  const base = 'http://127.0.0.1:3000';
  const response = await request.get(base + '/api/comic');
  if (!response.ok()) throw Error('无法读取漫画列表 ' + response.status());
  const { projects } = await response.json();
  const name = process.env.WS_TEST_COMIC || projects.find(p => p.composed && p.generated)?.name || projects[0]?.name;
  if (!name) throw Error('漫画界面测试需要至少一个项目');
  return base + '/#/ws/comic/' + encodeURIComponent(name);
}
