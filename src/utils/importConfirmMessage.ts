import type { ConflictStrategy } from './dataTransfer'

export const getImportConfirmMessage = (t: (key: string) => string, conflictStrategy: ConflictStrategy) => {
  if (conflictStrategy === 'overwrite') {
    return t('dataManagement.confirmImportOverwrite')
  }

  return t('dataManagement.confirmImportSkip')
}
