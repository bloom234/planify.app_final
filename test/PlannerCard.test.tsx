import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlannerCard } from '../components/PlannerCard';
import { PlannerData } from '../types';

const samplePlanner: PlannerData = {
  title: 'My Study Plan',
  type: 'Daily',
  schedule: [
    { time: '08:00', activity: 'Wake up', category: 'routine' },
    { time: '09:00', activity: 'Math class', category: 'study' },
    { time: '12:00', activity: 'Lunch', category: 'break' },
  ],
  theme: 'simple',
};

describe('PlannerCard component', () => {
  it('renders planner title and type', () => {
    render(<PlannerCard data={samplePlanner} />);
    expect(screen.getByText('My Study Plan')).toBeInTheDocument();
    expect(screen.getByText('Daily Plan')).toBeInTheDocument();
  });

  it('renders all schedule items', () => {
    render(<PlannerCard data={samplePlanner} />);
    expect(screen.getByText('Wake up')).toBeInTheDocument();
    expect(screen.getByText('Math class')).toBeInTheDocument();
    expect(screen.getByText('Lunch')).toBeInTheDocument();
  });

  it('renders time slots', () => {
    render(<PlannerCard data={samplePlanner} />);
    expect(screen.getByText('08:00')).toBeInTheDocument();
    expect(screen.getByText('09:00')).toBeInTheDocument();
    expect(screen.getByText('12:00')).toBeInTheDocument();
  });

  it('renders category labels', () => {
    render(<PlannerCard data={samplePlanner} />);
    expect(screen.getByText('routine')).toBeInTheDocument();
    expect(screen.getByText('study')).toBeInTheDocument();
    expect(screen.getByText('break')).toBeInTheDocument();
  });

  it('toggles a task done/undone on click', async () => {
    const user = userEvent.setup();
    render(<PlannerCard data={samplePlanner} />);

    const activity = screen.getByText('Wake up');
    // Initially not done – no line-through
    expect(activity).not.toHaveClass('line-through');

    // Click the row to toggle
    await user.click(activity);
    expect(activity).toHaveClass('line-through');

    // Click again to untoggle
    await user.click(activity);
    expect(activity).not.toHaveClass('line-through');
  });

  it('renders download buttons', () => {
    render(<PlannerCard data={samplePlanner} />);
    expect(screen.getByText('Download PNG')).toBeInTheDocument();
    expect(screen.getByText('Download PDF')).toBeInTheDocument();
  });
});
