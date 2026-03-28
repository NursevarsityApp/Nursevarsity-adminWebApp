// Study Material types – aligned with Nurse-StudyCategories / Nurse-StudyTopics DynamoDB tables

export interface StudyTopicSummary {
  id: string           // alias for topicId
  topicId: string
  categoryId: string
  title: string
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface StudyTopic extends StudyTopicSummary {
  body: string         // resolved HTML content (may come from S3)
  contentUrl: string | null
}

export interface StudyCategory {
  id: string           // alias for categoryId
  categoryId: string
  name: string
  icon: string
  createdAt: string
  topics: StudyTopicSummary[]
}

export interface CreateTopicData {
  title: string
  body: string
  categoryId: string
  tags: string[]
}

export interface CreateCategoryData {
  name: string
  icon?: string
}
