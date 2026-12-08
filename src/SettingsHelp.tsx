export function SettingsHelp({tokenSaved}:{tokenSaved:boolean}){
 return <>
  <details open={!tokenSaved}><summary>1. GitHubトークンの作り方（最初に1回・期限切れのとき）</summary>
   <ol>
    <li>PCのブラウザでGitHubにログインし、右上のアイコン → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token と進みます。</li>
    <li>Token nameには分かりやすい名前（例：knowledge-viewer）を付けます。名前は動作に影響しません。</li>
    <li>Expirationは1年にします。期限切れになったら同じ手順で作り直し、このアプリに貼り直します。</li>
    <li>Resource ownerで報告書リポジトリの所有者（GitYsk）を選びます。Repository accessで Only select repositories を選び、knowledge-reports だけを指定します。</li>
    <li>Permissions → Repository permissions → Contents を Read-only にします。ほかの権限は追加しません。</li>
    <li>Generate tokenを押し、表示された <code>github_pat_...</code> をすぐコピーします。<strong>この画面を閉じると再表示できません。</strong></li>
    <li>このアプリの「GitHubトークン」に貼り付け、［設定を保存］→［接続テスト］→ 画面上部の［更新］を押します。</li>
    <li>Chromeのメニューから「ホーム画面に追加」を選んでインストールします。</li>
   </ol>
   <h3>うまくいかないとき</h3>
   <p>一覧に「We failed to generate the API credential, please try again.」と出たら、そのトークンは作成されていません。その行を［Delete］で消し、作り直します。続けて失敗する場合は、数分待つ、シークレットウィンドウや別のブラウザを使う、<a href="https://www.githubstatus.com/" target="_blank" rel="noopener noreferrer">GitHub Status</a>で障害を確認する、の順で試してください。</p>
   <ul><li>401：無効または期限切れです。作り直して貼り直してください。</li><li>403：Contents: Read-only と対象リポジトリ knowledge-reports を確認してください。</li><li>404：所有者、リポジトリ名、ブランチ、報告書ファイルを確認してください。</li></ul>
   <h3>安全のために</h3>
   <p>トークンはこの端末のブラウザ内に保存され、暗号化されません。gitysk.github.io の他のアプリとオリジンを共有するため、他のアプリに問題があると読まれる可能性があります。権限は knowledge-reports の読み取りだけにしてください。</p>
   <p>スマホをなくしたときや機種変更したときは、GitHubの同じ画面でトークンを［Delete］してください。</p>
  </details>
  <details><summary>2. 毎週の使い方</summary><ol>
   <li>登録済みのPCが毎週日曜0:00に点検し、報告書を作ります。PCの電源が切れていた場合は、次回起動時に作ります。</li>
   <li>［更新］を押し、「推移」「現状」で全体を見て、「提案」で項目ごとに判断します。読み終えた提案は「確認済み」にチェックします。</li>
   <li>「指示文」で件数を確認し、［コピーしてClaude Codeを開く］を押します。Claudeアプリで貼り付けて送信してください。</li>
   <li>実行結果は翌週の「前回の実行結果」に出ます。すぐ確かめる場合は、ClaudeアプリでClaude Codeの報告を見ます。</li>
   <li>プリファレンス指示が変わったら、アプリの案内に従い、PCの <code>プリファレンス指示.txt</code> をClaudeの設定に貼り直します。</li>
  </ol></details>
  <details><summary>3. 「Claude Codeを開くURL（手動）」とは</summary>
   <p>PCで動くRemote ControlのセッションURL（<a href="https://claude.ai/code" target="_blank" rel="noopener noreferrer">https://claude.ai/code/...</a>）です。［コピーしてClaude Codeを開く］の移動先になります。</p>
   <p>普段は空欄で構いません。報告書にURLがある場合は報告書のURLを優先し、空の場合だけここに入れたURLを使います。</p>
   <p>URLが必要な場合はPCで次を実行し、表示されたURLを貼ります。</p>
   <pre>{'Set-Location D:\\LLM_folder; claude remote-control --name "Knowledge apply"'}</pre>
   <p>PCの再起動後などに開いた画面が反応しない場合は、PCで上のコマンドを実行し直します。［コピー］を押し、Claudeアプリのセッション一覧で「Knowledge apply」を開いて貼り付けてください。</p>
  </details>
 </>;
}