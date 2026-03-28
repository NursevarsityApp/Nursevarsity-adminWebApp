export interface LoungePost {
  id: string        // alias for postId
  postId: string
  createdAt: string
  content: string
  type: string
  mediaUrl?: string | null
  adminProfileImg?: string | null
  createdBy: string
  reactions: Record<string, number>
  totalReactions: number
  views: number     // maps to seenCount from backend
  timestamp: string // human-readable, computed from createdAt
}

export interface LoungePoll {
  id: string        // alias for pollId
  pollId: string
  createdAt: string
  question: string
  title: string     // same as question, kept for UI compatibility
  options: PollOption[]
  totalVotes: number
  isActive: boolean
  expiresAt: string
}

export interface PollOption {
  id: string        // alias for optionId
  optionId: string
  text: string
  votes: number
  percentage: number
  emoji?: string
}

export interface CreatePostData {
  content: string
  type?: string
  mediaUrl?: string
}

export interface CreatePollData {
  question: string
  options: string[]
  expiresInHours?: number
}
