# Contributing / コントリビューション

Thanks for your interest in music-link-resolver. Issues and pull requests are
welcome in English or Japanese.

ご関心ありがとうございます。Issue と Pull Request は英語でも日本語でも大丈夫です。

## Development / 開発

```bash
bun install
bun run typecheck
bun test
```

## Guidelines / ガイドライン

- Keep changes small and focused; one topic per pull request.
  変更は小さく絞り、1つの Pull Request につき1つの話題にしてください。
- Add or update tests for behavior changes.
  挙動を変える場合はテストを追加・更新してください。
- No API keys or secrets in code, tests, or fixtures.
  APIキーや秘密情報をコード・テストに含めないでください。
- Commit messages in English, e.g. `fix: handle Deezer short links`.
  コミットメッセージは英語でお願いします。
