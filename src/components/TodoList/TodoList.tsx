import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useTranslation } from 'react-i18next'
import type { ProjectFilter, Todo, TodoView } from '../../types/todo'
import { useNow } from '../../hooks/useNow'
import { isCompletedToday } from '../../utils/todoLogic'
import { TodoItem } from '../TodoItem/TodoItem'
import styles from './TodoList.module.css'

interface TodoListProps {
  todos: Todo[]
  selectedFilter: ProjectFilter
  view: TodoView
  onViewChange: (view: TodoView) => void
  onToggleComplete: (id: string) => void
  onToggleToday: (id: string) => void
  onDelete: (id: string) => void
  onUpdateTask: (id: string, task: string) => void
  onOpenTimeSession: (id: string) => void
  onReorder: (activeId: string, overId: string) => void
  syncVersion: number
}

export function TodoList({
  todos,
  selectedFilter,
  view,
  onViewChange,
  onToggleComplete,
  onToggleToday,
  onDelete,
  onUpdateTask,
  onOpenTimeSession,
  onReorder,
  syncVersion,
}: TodoListProps) {
  const { t } = useTranslation()
  const now = useNow()
  const filterBySelectedFilter = (todo: Todo) => {
    if (selectedFilter === 'all') {
      return true
    }
    if (selectedFilter === 'general') {
      return todo.project === null
    }
    return todo.project === selectedFilter
  }
  const filterByView = (todo: Todo) => view === 'todo' || todo.isToday === true

  const incompleteTodos = [...todos]
    .filter((todo) => !todo.completed && filterByView(todo) && filterBySelectedFilter(todo))
    .sort((a, b) => a.order - b.order)

  const completedTodos = [...todos]
    .filter(
      (todo) =>
        filterByView(todo) &&
        isCompletedToday(todo, now) &&
        filterBySelectedFilter(todo),
    )
    .sort((a, b) => {
      const aTime = a.completedAt?.getTime() ?? 0
      const bTime = b.completedAt?.getTime() ?? 0
      return bTime - aTime
    })

  const handleDragEnd = (event: DragEndEvent) => {
    const activeId = event.active.id as string
    const overId = event.over?.id as string

    if (!overId || activeId === overId) {
      return
    }

    onReorder(activeId, overId)
  }

  return (
    <div className={styles.container}>
      <section className={styles.section}>
        <h2 className={`${styles.heading} ${styles.viewHeading}`}>
          <button
            type="button"
            className={view === 'today' ? styles.activeView : styles.viewButton}
            aria-pressed={view === 'today'}
            onClick={() => onViewChange('today')}
          >
            Today
          </button>
          <span aria-hidden="true">|</span>
          <button
            type="button"
            className={view === 'todo' ? styles.activeView : styles.viewButton}
            aria-pressed={view === 'todo'}
            onClick={() => onViewChange('todo')}
          >
            ToDo
          </button>
        </h2>
        {incompleteTodos.length === 0 ? (
          <p className={styles.emptyText}>
            {view === 'today' && completedTodos.length === 0
              ? t('todoList.emptyToday')
              : t('todoList.emptyTodo')}
          </p>
        ) : (
          <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={incompleteTodos.map((todo) => todo.id)}
              strategy={verticalListSortingStrategy}
            >
              {incompleteTodos.map((todo) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  showTodayLabel={view === 'todo'}
                  onToggleComplete={onToggleComplete}
                  onToggleToday={onToggleToday}
                  onDelete={onDelete}
                  onUpdateTask={onUpdateTask}
                  onOpenTimeSession={onOpenTimeSession}
                  syncVersion={syncVersion}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>{t('todoList.completedHeading')}</h2>
        {completedTodos.length === 0 ? (
          <p className={styles.emptyText}>{t('todoList.emptyCompleted')}</p>
        ) : (
          completedTodos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggleComplete={onToggleComplete}
              onDelete={onDelete}
              onUpdateTask={onUpdateTask}
              onOpenTimeSession={onOpenTimeSession}
              syncVersion={syncVersion}
            />
          ))
        )}
      </section>
    </div>
  )
}
