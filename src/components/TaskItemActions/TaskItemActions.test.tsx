import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TaskItemActions } from './TaskItemActions'
import styles from './TaskItemActions.module.css'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('TaskItemActions', () => {
  it('shows all available actions in the requested order with labels', () => {
    const onToggleToday = vi.fn()
    render(
      <TaskItemActions
        isToday={false}
        onToggleToday={onToggleToday}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onOpenTimeSession={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'todoItem.actionsMenuButton' }))

    const items = screen.getAllByRole('menuitem')
    expect(items.map((item) => item.textContent)).toEqual([
      '☀todoItem.doTodayButton',
      '⏱todoItem.timeSessionButton',
      '✎todoItem.editButton',
      '🗑todoItem.deleteButton',
    ])
    expect(screen.getByRole('separator')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('menuitem', { name: 'todoItem.doTodayButton' }))

    expect(onToggleToday).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('offers to remove a todo from today when it is already marked', () => {
    render(
      <TaskItemActions
        isToday
        onToggleToday={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onOpenTimeSession={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'todoItem.actionsMenuButton' }))

    expect(screen.getByRole('menuitem', { name: 'todoItem.somedayButton' })).toBeInTheDocument()
  })

  it('omits the today action when no toggle handler is provided', () => {
    render(
      <TaskItemActions
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onOpenTimeSession={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'todoItem.actionsMenuButton' }))

    expect(screen.queryByRole('menuitem', { name: 'todoItem.doTodayButton' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'todoItem.somedayButton' })).not.toBeInTheDocument()
  })

  it('accounts for the today action when deciding whether to flip the menu', () => {
    const originalInnerHeight = window.innerHeight
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 260 })

    try {
      render(
        <TaskItemActions
          isToday={false}
          onToggleToday={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
          onOpenTimeSession={vi.fn()}
        />,
      )

      const trigger = screen.getByRole('button', { name: 'todoItem.actionsMenuButton' })
      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 80, 20, 20))
      fireEvent.click(trigger)

      expect(screen.getByRole('menu')).toHaveClass(styles.flipUp)
    } finally {
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: originalInnerHeight,
      })
    }
  })
})
