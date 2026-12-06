if (new URLSearchParams(location.search).get('calibracao') === '1') {
  void import('./calibracao-ui.ts')
} else {
  void import('./main.ts')
}
