export type ItemSource = 'issue' | 'todo' | 'note';

export type Urgency = 'low' | 'medium' | 'high' | 'critical';

export interface BacklogItem {
  id: string;
  title: string;
  source: ItemSource;
  status: 'open' | 'done' | 'snoozed';
  dueDate?: string; // ISO date
  tags: string[];
  urgency: Urgency;
  effortMinutes?: number;
  priority?: number; // explicit priority, higher = more important
  context?: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  snoozedUntil?: string; // ISO date
  snoozeReason?: string;
  dependencies?: string[]; // ids of items that must finish first
}

export interface QueueFilter {
  source?: ItemSource;
  tag?: string;
  dueBefore?: string;
  dueAfter?: string;
  snoozed?: boolean;
}

export interface Queue {
  items: BacklogItem[];
  generatedAt: string;
}
