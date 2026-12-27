import { useEffect, useRef, useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './TaskItemActions.module.css'

interface TaskItemActionsProps {
  isToday?: boolean
  onToggleToday?: () => void
  onEdit: () => void
  onDelete: () => void
  onOpenTimeSession: () => void
}

interface TaskActionMenuProps extends TaskItemActionsProps {
  onClose: () => void
  isFlipped: boolean
  triggerRef: RefObject<HTMLButtonElement | null>
}

function TaskActionMenu({
  isToday,
  onToggleToday,
  onEdit,
  onDelete,
  onOpenTimeSession,
  onClose,
  isFlipped,
  triggerRef,
}: TaskActionMenuProps) {
  const { t } = useTranslation()
  const menuRef = useRef<HTMLDivElement>(null)
  const firstItemRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    firstItemRef.current?.focus()
  }, [])

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        !(event.target instanceof Node) ||
        menuRef.current?.contains(event.target) ||
        triggerRef.current?.contains(event.target)
      ) {
        return
      }

      onClose()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose, triggerRef])

  const handleAction = (action: () => void) => {
    action()
    onClose()
  }

  return (
    <div
      ref={menuRef}
      className={`${styles.menu} ${isFlipped ? styles.flipUp : ''}`}
      role="menu"
    >
      {onToggleToday ? (
        <button
          ref={firstItemRef}
          type="button"
          role="menuitem"
          onClick={() => handleAction(onToggleToday)}
        >
          <span aria-hidden="true">{isToday ? '↻' : '☀'}</span>
          <span>{isToday ? t('todoItem.somedayButton') : t('todoItem.doTodayButton')}</span>
        </button>
      ) : null}
      <button
        ref={!onToggleToday ? firstItemRef : undefined}
        type="button"
        role="menuitem"
        onClick={() => handleAction(onOpenTimeSession)}
      >
        <span aria-hidden="true">⏱</span>
        <span>{t('todoItem.timeSessionButton')}</span>
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => handleAction(onEdit)}
      >
        <span aria-hidden="true">✎</span>
        <span>{t('todoItem.editButton')}</span>
      </button>
      <div className={styles.menuSeparator} role="separator" />
      <button
        type="button"
        role="menuitem"
        onClick={() => handleAction(onDelete)}
      >
        <span aria-hidden="true">🗑</span>
        <span>{t('todoItem.deleteButton')}</span>
      </button>
    </div>
  )
}

export function TaskItemActions({
  isToday,
  onToggleToday,
  onEdit,
  onDelete,
  onOpenTimeSession,
}: TaskItemActionsProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [isFlipped, setIsFlipped] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const closeMenu = () => {
    setIsOpen(false)
    triggerRef.current?.focus()
  }

  const toggleMenu = () => {
    if (isOpen) {
      closeMenu()
      return
    }

    const triggerRect = triggerRef.current?.getBoundingClientRect()
    const menuItemCount = onToggleToday ? 4 : 3
    const menuHeight = menuItemCount * 44 + 19 // menu padding, border, and separator
    setIsFlipped(Boolean(triggerRect && triggerRect.bottom + menuHeight > window.innerHeight))
    setIsOpen(true)
  }

  return (
    <div className={styles.container}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.menuTrigger}
        aria-label={t('todoItem.actionsMenuButton')}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={toggleMenu}
      >
        <span aria-hidden="true">⋮</span>
      </button>
      {isOpen ? (
        <TaskActionMenu
          isToday={isToday}
          onToggleToday={onToggleToday}
          onEdit={onEdit}
          onDelete={onDelete}
          onOpenTimeSession={onOpenTimeSession}
          onClose={closeMenu}
          isFlipped={isFlipped}
          triggerRef={triggerRef}
        />
      ) : null}
    </div>
  )
}