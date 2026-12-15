import base from './ui-base.json';

const L = (zh, tw, ja, en) => ({ zh, tw, ja, en });
export const LANGS = [['zh', '简'], ['tw', '繁'], ['ja', '日'], ['en', 'EN']];
export const HTML_LANG = { zh: 'zh-Hans', tw: 'zh-Hant', ja: 'ja', en: 'en' };

const extra = {
  editor: L('编辑视图', '編輯視圖', '編集ビュー', 'Editor view'),
  footer: L('非营利粉丝网站。Fate 系列相关名称与图像的权利归 TYPE-MOON 及各权利方所有。', '非營利粉絲網站。Fate 系列相關名稱與圖像的權利歸 TYPE-MOON 及各權利方所有。', '非営利のファンサイトです。Fate シリーズの名称・画像の権利は TYPE-MOON および各権利者に帰属します。', 'A non-profit fan site. Fate names and images belong to TYPE-MOON and their respective owners.'),
  credit: L('图片来源', '圖片來源', '画像の出典', 'Image credit'),
  share: L('复制链接', '複製連結', 'リンクをコピー', 'Copy link'),
  copied: L('已复制', '已複製', 'コピーしました', 'Copied'),
  mapStd: L('标准地图', '標準地圖', '標準地図', 'Standard map'),
  mapCn: L('天地图', '天地圖', '天地図', 'Tianditu'),
  mapOsm: L('OpenStreetMap', 'OpenStreetMap', 'OpenStreetMap', 'OpenStreetMap'),
  loadFail: L('数据加载失败，请刷新重试。', '資料載入失敗，請重新整理再試。', 'データの読み込みに失敗しました。再読み込みしてください。', 'Could not load data. Please reload.'),
  // admin
  loginH: L('编辑视图登录', '編輯視圖登入', '編集ビューにログイン', 'Editor sign-in'),
  loginNote: L('使用对本仓库有写入权限的 GitHub 令牌（fine-grained token，只授权本仓库的 Contents 读写）。令牌只保存在这台设备的浏览器里。没有写入权限的人即使打开此页也无法修改任何内容。', '使用對本倉庫有寫入權限的 GitHub 權杖（fine-grained token，只授權本倉庫的 Contents 讀寫）。權杖只保存在這台裝置的瀏覽器裡。沒有寫入權限的人即使打開此頁也無法修改任何內容。', 'このリポジトリへの書き込み権限がある GitHub トークン（fine-grained token、このリポジトリの Contents の読み書きのみ）を使います。トークンはこの端末のブラウザにだけ保存されます。権限のない人はこのページを開いても何も変更できません。', 'Use a GitHub fine-grained token with Contents read/write on this repository only. It is stored only in this browser. Without write access, nobody can change anything here.'),
  repo: L('仓库 (owner/repo)', '倉庫 (owner/repo)', 'リポジトリ (owner/repo)', 'Repository (owner/repo)'),
  branch: L('分支', '分支', 'ブランチ', 'Branch'),
  token: L('令牌', '權杖', 'トークン', 'Token'),
  signIn: L('登录', '登入', 'ログイン', 'Sign in'),
  signOut: L('退出登录', '登出', 'ログアウト', 'Sign out'),
  noPush: L('这个令牌没有本仓库的写入权限。', '這個權杖沒有本倉庫的寫入權限。', 'このトークンにはリポジトリへの書き込み権限がありません。', 'This token cannot write to the repository.'),
  authFail: L('登录失败：', '登入失敗：', 'ログインに失敗しました：', 'Sign-in failed: '),
  cPlaces: L('地点', '地點', 'スポット', 'Places'),
  cRelics: L('圣遗物', '聖遺物', '聖遺物', 'Relics'),
  cCharacters: L('人物', '人物', '人物', 'Characters'),
  cWorks: L('作品', '作品', '作品', 'Works'),
  cQuiz: L('测验题', '測驗題', 'クイズ', 'Quiz'),
  add: L('新增', '新增', '追加', 'Add'),
  editItem: L('编辑', '編輯', '編集', 'Edit'),
  save: L('保存并发布', '儲存並發佈', '保存して公開', 'Save & publish'),
  saving: L('正在提交到 GitHub…', '正在提交到 GitHub…', 'GitHub に送信中…', 'Committing to GitHub…'),
  savedLive: L('已提交。网站会在 1–3 分钟后自动更新。', '已提交。網站會在 1–3 分鐘後自動更新。', '送信しました。1〜3分ほどでサイトに反映されます。', 'Committed. The site updates in 1–3 minutes.'),
  saveFail: L('提交失败：', '提交失敗：', '送信に失敗しました：', 'Commit failed: '),
  conflict: L('数据在别处被修改过，已重新载入，请再保存一次。', '資料在別處被修改過，已重新載入，請再儲存一次。', '別の場所でデータが変更されていたため再読み込みしました。もう一度保存してください。', 'The data changed elsewhere and was reloaded; please save again.'),
  invalid: L('请检查：', '請檢查：', '確認してください：', 'Please check: '),
  idTaken: L('ID 已存在', 'ID 已存在', 'ID が重複しています', 'ID already exists'),
  idFmt: L('ID 只能用小写字母、数字、下划线和连字符', 'ID 只能用小寫字母、數字、底線和連字號', 'ID は小文字英数字・_・- のみ', 'ID may use a–z, 0–9, _ and - only'),
  inUse: L('无法删除，仍被引用：', '無法刪除，仍被引用：', '参照されているため削除できません：', 'Cannot delete; still used by: '),
  del: L('删除', '刪除', '削除', 'Delete'),
  delC: L('再点一次确认删除', '再點一次確認刪除', 'もう一度押すと削除', 'Click again to delete'),
  back: L('返回列表', '返回列表', '一覧に戻る', 'Back to list'),
  filter: L('筛选…', '篩選…', '絞り込み…', 'Filter…'),
  pick: L('在地图上点选位置', '在地圖上點選位置', '地図上で位置を選ぶ', 'Pick on map'),
  upload: L('上传图片', '上傳圖片', '画像をアップロード', 'Upload image'),
  removeImg: L('移除图片', '移除圖片', '画像を外す', 'Remove image'),
  imgNote: L('图片会压缩到最长边 1200px 后提交到仓库。请只上传你拥有权利或允许转载的图片，并填写来源。', '圖片會壓縮到最長邊 1200px 後提交到倉庫。請只上傳你擁有權利或允許轉載的圖片，並填寫來源。', '画像は長辺 1200px に縮小してリポジトリに保存されます。権利を持つか転載が許可された画像だけを使い、出典を記入してください。', 'Images are shrunk to 1200px and committed to the repo. Upload only images you may use, and fill in the credit.'),
  optRight: L('正确答案', '正確答案', '正解', 'Correct answer'),
  optWrong: L('错误选项', '錯誤選項', '不正解の選択肢', 'Wrong option'),
  question: L('题目', '題目', '問題', 'Question'),
  cls: L('职阶', '職階', 'クラス', 'Class'),
  kind: L('分类', '分類', '分類', 'Kind'),
  place: L('所在地点', '所在地點', '所在地', 'Location'),
  noneOpt: L('（无）', '（無）', '（なし）', '(none)'),
  creditA: L('动画图片来源', '動畫圖片來源', 'アニメ画像の出典', 'Anime image credit'),
  creditR: L('现实照片来源', '現實照片來源', '現地写真の出典', 'Real photo credit'),
  id: L('ID（网址中使用，保存后不可改）', 'ID（網址中使用，儲存後不可改）', 'ID（URL に使用、保存後は変更不可）', 'ID (used in links; fixed once saved)'),
  noRepo: L('尚未设置仓库。', '尚未設定倉庫。', 'リポジトリが未設定です。', 'No repository configured.'),
  unsaved: L('有未保存的修改', '有未儲存的修改', '未保存の変更があります', 'Unsaved changes'),
};

export const UI = { ...base, ...extra };
export function makeT(getLang) {
  const tr = (k) => (UI[k] || {})[getLang()] ?? k;
  const tx = (o) => (o ? o[getLang()] || o.zh || o.en || o.ja || o.tw || '' : '');
  return { tr, tx };
}
