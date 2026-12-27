import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../db/database'
import type { ProjectFilter as ProjectFilterType } from '../../types/todo'
import styles from './ProjectFilter.module.css'

interface ProjectFilterProps {
  selectedFilter: ProjectFilterType
  onFilterChange: (filter: ProjectFilterType) => void
}

const FILTERS: ProjectFilterType[] = ['all', 'general']

export function ProjectFilter({
  selectedFilter,
  onFilterChange,
}: ProjectFilterProps) {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)
  const incompleteTodos = useLiveQuery(() =>
    db.todos.filter((todo) => todo.completedAt === null && todo.project !== null).toArray(),
  )
  const projectNames = Array.from(
    new Set(incompleteTodos?.flatMap((todo) => (todo.project ? [todo.project] : [])) ?? [])
  ).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))

  useEffect(() => {
    if (
      selectedFilter !== 'all' &&
      selectedFilter !== 'general' &&
      incompleteTodos &&
      !projectNames.includes(selectedFilter)
    ) {
      onFilterChange('all')
    }
  }, [incompleteTodos, onFilterChange, projectNames, selectedFilter])

  if (!incompleteTodos || projectNames.length === 0) {
    return null
  }

  const filters = [...FILTERS, ...projectNames]

  const getLabel = (filter: ProjectFilterType) => {
    if (filter === 'all') {
      return t('projectFilter.all')
    }
    if (filter === 'general') {
      return t('projectFilter.general')
    }
    return filter
  }

  return (
    <div className={styles.container}>
      <button
        type="button"
        className={styles.toggle}
        aria-label={`${t('projectFilter.label')} ${getLabel(selectedFilter)} ${t(
          isExpanded ? 'projectFilter.collapse' : 'projectFilter.expand',
        )}`}
        aria-expanded={isExpanded}
        aria-controls="project-filter-options"
        onClick={() => setIsExpanded((expanded) => !expanded)}
      >
        <span className={styles.label}>{t('projectFilter.label')}</span>
        <span className={styles.selectedFilter}>{getLabel(selectedFilter)}</span>
        <span className={styles.indicator} aria-hidden="true">
          {isExpanded ? '▼' : '▶'}
        </span>
      </button>
      <div id="project-filter-options" className={styles.filterList} hidden={!isExpanded}>
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            className={`${styles.filterButton} ${
              selectedFilter === filter ? styles.active : ''
            }`}
            onClick={() => onFilterChange(filter)}
          >
            {getLabel(filter)}
          </button>
        ))}
      </div>
    </div>
  )
}
