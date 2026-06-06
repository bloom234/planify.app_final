import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Quiz } from '../components/Quiz';
import { QuizQuestion } from '../types';

const sampleQuestions: QuizQuestion[] = [
  {
    question: 'What is 2+2?',
    options: ['3', '4', '5', '6'],
    correctAnswerIndex: 1,
    explanation: '2+2 equals 4.',
  },
  {
    question: 'Capital of France?',
    options: ['Berlin', 'Madrid', 'Paris', 'Rome'],
    correctAnswerIndex: 2,
    explanation: 'Paris is the capital of France.',
  },
];

describe('Quiz component', () => {
  it('renders the first question', () => {
    render(<Quiz questions={sampleQuestions} topic="Math" />);
    expect(screen.getByText('What is 2+2?')).toBeInTheDocument();
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
  });

  it('renders all answer options', () => {
    render(<Quiz questions={sampleQuestions} topic="Math" />);
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('shows explanation after submitting an answer', async () => {
    const user = userEvent.setup();
    render(<Quiz questions={sampleQuestions} topic="Math" />);

    // Select the correct answer (index 1 → "4")
    await user.click(screen.getByText('4'));
    await user.click(screen.getByRole('button', { name: /check answer/i }));

    expect(screen.getByText(/2\+2 equals 4/)).toBeInTheDocument();
  });

  it('increments score on correct answer and advances', async () => {
    const user = userEvent.setup();
    render(<Quiz questions={sampleQuestions} topic="Math" />);

    // Answer question 1 correctly
    await user.click(screen.getByText('4'));
    await user.click(screen.getByRole('button', { name: /check answer/i }));
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Now we should see question 2
    expect(screen.getByText('Capital of France?')).toBeInTheDocument();
    expect(screen.getByText('Question 2 of 2')).toBeInTheDocument();
  });

  it('shows completion screen after final question', async () => {
    const user = userEvent.setup();
    render(<Quiz questions={sampleQuestions} topic="Math" />);

    // Q1 – correct
    await user.click(screen.getByText('4'));
    await user.click(screen.getByRole('button', { name: /check answer/i }));
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Q2 – incorrect
    await user.click(screen.getByText('Berlin'));
    await user.click(screen.getByRole('button', { name: /check answer/i }));
    await user.click(screen.getByRole('button', { name: /finish/i }));

    expect(screen.getByText('Quiz Completed!')).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
  });

  it('does not allow submitting without selecting an option', async () => {
    const user = userEvent.setup();
    render(<Quiz questions={sampleQuestions} topic="Math" />);

    const submitBtn = screen.getByRole('button', { name: /check answer/i });
    expect(submitBtn).toBeDisabled();
  });
});
