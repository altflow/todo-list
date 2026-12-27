import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { ProjectFilter } from './ProjectFilter'
import type { ProjectFilter as ProjectFilterType } from '../../types/todo'

const { mockUseLiveQuery } = vi.hoisted(() => ({
  mockUseLiveQuery: vi.fn(),
}))

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: mockUseLiveQuery,
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('ProjectFilter', () => {
  beforeEach(() => {
    mockUseLiveQuery.mockReturnValue([
      { project: 'Project A' },
      { project: 'Project B' },
    ])
  })

  it('starts collapsed and expands the project options when toggled', () => {
    render(<ProjectFilter selectedFilter="all" onFilterChange={vi.fn()} />)

    const toggle = screen.getByRole('button', { name: /projectFilter\.label/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.getByRole('button', { name: 'projectFilter.all', hidden: true }),
    ).not.toBeVisible()

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'projectFilter.all' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Project A' })).toBeVisible()
  })

  it('keeps the selected filter visible in the collapsed heading', () => {
    function StatefulProjectFilter() {
      const [selectedFilter, setSelectedFilter] = useState<ProjectFilterType>('Project A')
      return (
        <ProjectFilter selectedFilter={selectedFilter} onFilterChange={setSelectedFilter} />
      )
    }

    render(<StatefulProjectFilter />)

    const toggle = screen.getByRole('button', { name: /projectFilter\.label/ })
    expect(toggle).toHaveTextContent('Project A')

    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('button', { name: 'Project B' }))
    expect(toggle).toHaveTextContent('Project B')

    fireEvent.click(toggle)
    expect(toggle).toHaveTextContent('Project B')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
})
