import type { Metadata } from 'next';
import { BoardView } from '@/components/board/BoardView';

export const metadata: Metadata = {
  title: 'Board · Daily Work Todo',
};

export default function BoardPage() {
  return <BoardView />;
}
