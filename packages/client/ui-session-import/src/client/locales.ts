/**
 * `session-import` namespace dictionary: the "Import from Claude Code" dialog
 * and its trigger.
 */

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  'dialog.title': '从 Claude Code 导入',
  'dialog.close': '关闭',
  'dialog.cancel': '取消',
  'dialog.import': '导入',
  'dialog.empty': '未找到 Claude Code 会话。',
  'dialog.loading': '正在查找 Claude Code 会话…',
  'dialog.searchPlaceholder': '按名称或路径搜索…',
  'dialog.noMatches': '没有会话与搜索匹配。',
  'sections.running': '运行中',
  'sections.done': '已结束',
} satisfies Record<string, string>

/** The session-import namespace key union. */
export type SessionImportKey = keyof typeof zh

/** English dictionary, checked complete against the zh key set. */
export const en = {
  'dialog.title': 'Import from Claude Code',
  'dialog.close': 'Close',
  'dialog.cancel': 'Cancel',
  'dialog.import': 'Import',
  'dialog.empty': 'No Claude Code sessions found.',
  'dialog.loading': 'Looking for Claude Code sessions…',
  'dialog.searchPlaceholder': 'Search by name or path…',
  'dialog.noMatches': 'No sessions match your search.',
  'sections.running': 'Running',
  'sections.done': 'Finished',
} satisfies Record<SessionImportKey, string>

/** Japanese dictionary, checked complete against the zh key set. */
export const ja = {
  'dialog.title': 'Claude Code からインポート',
  'dialog.close': '閉じる',
  'dialog.cancel': 'キャンセル',
  'dialog.import': 'インポート',
  'dialog.empty': 'Claude Code のセッションが見つかりません。',
  'dialog.loading': 'Claude Code のセッションを検索しています…',
  'dialog.searchPlaceholder': '名前またはパスで検索…',
  'dialog.noMatches': '検索に一致するセッションはありません。',
  'sections.running': '実行中',
  'sections.done': '終了',
} satisfies Record<SessionImportKey, string>

/** Spanish dictionary, checked complete against the zh key set. */
export const es = {
  'dialog.title': 'Importar desde Claude Code',
  'dialog.close': 'Cerrar',
  'dialog.cancel': 'Cancelar',
  'dialog.import': 'Importar',
  'dialog.empty': 'No se encontraron sesiones de Claude Code.',
  'dialog.loading': 'Buscando sesiones de Claude Code…',
  'dialog.searchPlaceholder': 'Buscar por nombre o ruta…',
  'dialog.noMatches': 'Ninguna sesión coincide con la búsqueda.',
  'sections.running': 'En ejecución',
  'sections.done': 'Finalizadas',
} satisfies Record<SessionImportKey, string>

/** French dictionary, checked complete against the zh key set. */
export const fr = {
  'dialog.title': 'Importer depuis Claude Code',
  'dialog.close': 'Fermer',
  'dialog.cancel': 'Annuler',
  'dialog.import': 'Importer',
  'dialog.empty': 'Aucune session Claude Code trouvée.',
  'dialog.loading': 'Recherche des sessions Claude Code…',
  'dialog.searchPlaceholder': 'Rechercher par nom ou chemin…',
  'dialog.noMatches': 'Aucune session ne correspond à la recherche.',
  'sections.running': 'En cours',
  'sections.done': 'Terminées',
} satisfies Record<SessionImportKey, string>

/** German dictionary, checked complete against the zh key set. */
export const de = {
  'dialog.title': 'Aus Claude Code importieren',
  'dialog.close': 'Schließen',
  'dialog.cancel': 'Abbrechen',
  'dialog.import': 'Importieren',
  'dialog.empty': 'Keine Claude-Code-Sitzungen gefunden.',
  'dialog.loading': 'Claude-Code-Sitzungen werden gesucht…',
  'dialog.searchPlaceholder': 'Nach Name oder Pfad suchen…',
  'dialog.noMatches': 'Keine Sitzung entspricht der Suche.',
  'sections.running': 'Laufend',
  'sections.done': 'Beendet',
} satisfies Record<SessionImportKey, string>

/** Russian dictionary, checked complete against the zh key set. */
export const ru = {
  'dialog.title': 'Импорт из Claude Code',
  'dialog.close': 'Закрыть',
  'dialog.cancel': 'Отмена',
  'dialog.import': 'Импортировать',
  'dialog.empty': 'Сеансы Claude Code не найдены.',
  'dialog.loading': 'Поиск сеансов Claude Code…',
  'dialog.searchPlaceholder': 'Поиск по имени или пути…',
  'dialog.noMatches': 'Нет сеансов, соответствующих поиску.',
  'sections.running': 'Выполняются',
  'sections.done': 'Завершены',
} satisfies Record<SessionImportKey, string>

/** Portuguese dictionary, checked complete against the zh key set. */
export const pt = {
  'dialog.title': 'Importar do Claude Code',
  'dialog.close': 'Fechar',
  'dialog.cancel': 'Cancelar',
  'dialog.import': 'Importar',
  'dialog.empty': 'Nenhuma sessão do Claude Code encontrada.',
  'dialog.loading': 'Procurando sessões do Claude Code…',
  'dialog.searchPlaceholder': 'Pesquisar por nome ou caminho…',
  'dialog.noMatches': 'Nenhuma sessão corresponde à pesquisa.',
  'sections.running': 'Em execução',
  'sections.done': 'Concluídas',
} satisfies Record<SessionImportKey, string>
