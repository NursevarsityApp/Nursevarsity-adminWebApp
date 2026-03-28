export interface Story {
  id: string         // alias for storyId
  storyId: string
  createdAt: string  // ISO – used as DynamoDB sort key
  updatedAt: string
  title: string
  excerpt: string
  content: string
  coverImage: string | null
  author: {
    name: string
    avatar: string | null
    timeAgo: string
  }
  date: string       // human-readable date
  stats: {
    replies: number
    likes: number
  }
  featured: boolean
  published: boolean
  views: number
}

export interface CreateStoryData {
  title: string
  content: string
  coverImage?: string | null
  featured?: boolean
}

/* these types remain for CreateEditStoryPage */
export type QuestionType =
  | 'text'
  | 'multiple-choice'
  | 'drag-drop'
  | 'pictorial'
  | 'matrix-grid'
  | 'enhanced-hotspot'
  | 'close-dropdown'
  | 'ordered-response'

export interface QuestionBuilderItem {
  id: QuestionType
  label: string
  description: string
  icon: string
}
