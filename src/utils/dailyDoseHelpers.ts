/**
 * Daily Boost Management - Quick Reference
 * 
 * This file provides quick code snippets for working with the Daily Dose feature.
 */

// ============================================================================
// IMPORTING THE CONTEXT
// ============================================================================

import { useDailyDose } from '../context/DailyDoseContext'

// ============================================================================
// USING THE CONTEXT IN COMPONENTS
// ============================================================================

// function MyComponent() {
//   const {
//     // State
//     doses,                    // All doses array
//     selectedMonth,            // Current selected month (0-11)
//     selectedYear,            // Current selected year
    
//     // Actions
//     addDose,                 // Add single dose
//     addMultipleDoses,        // Add multiple doses at once
//     updateDose,              // Update existing dose
//     deleteDose,              // Delete a dose
//     toggleDoseCompletion,    // Mark complete/incomplete
    
//     // Setters
//     setSelectedMonth,        // Change month
//     setSelectedYear,         // Change year
    
//     // Getters
//     getDosesForMonth,        // Get doses for specific month
//     getDoseByDate,           // Get dose by date string
//   } = useDailyDose()
  
//   // Your component logic...
// }

// // ============================================================================
// // EXAMPLES
// // ============================================================================

// // Example 1: Add a single dose
// function addNewDose() {
//   const { addDose } = useDailyDose()
  
//   addDose({
//     date: '2024-01-15',
//     title: 'Your care makes a difference',
//     description: 'Every patient you touch is transformed by your compassion.',
//   })
// }

// // Example 2: Add multiple doses at once
// function addBulkDoses() {
//   const { addMultipleDoses } = useDailyDose()
  
//   addMultipleDoses([
//     {
//       date: '2024-01-16',
//       title: 'You are appreciated',
//       description: 'Your hard work never goes unnoticed.',
//     },
//     {
//       date: '2024-01-17',
//       title: 'Keep going',
//       description: 'You are stronger than you think.',
//     },
//   ])
// }

// // Example 3: Update a dose
// function editDose(doseId: string) {
//   const { updateDose } = useDailyDose()
  
//   updateDose(doseId, {
//     title: 'Updated title',
//     description: 'Updated description',
//     // date: '2024-01-20', // Optional: change date
//   })
// }

// // Example 4: Get doses for current month
// function getCurrentMonthDoses() {
//   const { getDosesForMonth, selectedMonth, selectedYear } = useDailyDose()
  
//   const doses = getDosesForMonth(selectedMonth, selectedYear)
//   console.log(`Found ${doses.length} doses`)
//   return doses
// }

// // Example 5: Check if a date has a dose
// function checkDateAvailability(dateStr: string) {
//   const { getDoseByDate } = useDailyDose()
  
//   const existingDose = getDoseByDate(dateStr)
//   if (existingDose) {
//     console.log('Date is already taken')
//     return false
//   }
//   return true
// }

// // Example 6: Navigate months
// function navigateToNextMonth() {
//   const { selectedMonth, selectedYear, setSelectedMonth, setSelectedYear } = useDailyDose()
  
//   if (selectedMonth === 11) {
//     setSelectedMonth(0)
//     setSelectedYear(selectedYear + 1)
//   } else {
//     setSelectedMonth(selectedMonth + 1)
//   }
// }

// ============================================================================
// DATA STRUCTURE
// ============================================================================

/**
 * DailyDose Interface
 * 
 * @property {string} id - Unique identifier (auto-generated)
 * @property {string} date - ISO date string (YYYY-MM-DD)
 * @property {number} day - Day of month (1-31)
 * @property {string} title - Short motivational title
 * @property {string} description - Full motivational message
 * @property {number} month - Month index (0-11)
 * @property {number} year - Full year (e.g., 2024)
 * @property {boolean} repeatMonthly - Always true for new doses
 * @property {boolean} [completed] - Optional completion status
 * @property {string} createdAt - ISO timestamp
 * @property {string} updatedAt - ISO timestamp
 */

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

// Check if all required fields are filled
function validateDoseForm(formData: { date: string; title: string; description: string }) {
  const errors: Record<string, string> = {}
  
  if (!formData.date) {
    errors.date = 'Date is required'
  }
  
  if (!formData.title.trim()) {
    errors.title = 'Title is required'
  }
  
  if (!formData.description.trim()) {
    errors.description = 'Description is required'
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

// Check for duplicate dates
function checkDuplicateDate(dateStr: string, currentDoseId?: string) {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { getDoseByDate } = useDailyDose()
  
  const existingDose = getDoseByDate(dateStr)
  
  // If editing, allow same date for current dose
  if (existingDose && existingDose.id !== currentDoseId) {
    return true // Duplicate found
  }
  
  return false
}

// ============================================================================
// FORMATTING HELPERS
// ============================================================================

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const DAYS_OF_WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

function formatDoseDate(dose: { date: string }): string {
  const date = new Date(dose.date)
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function getDayOfWeek(dateStr: string): string {
  const date = new Date(dateStr)
  return DAYS_OF_WEEK[date.getDay()]
}

export {
  validateDoseForm,
  checkDuplicateDate,
  formatDoseDate,
  getDayOfWeek,
  MONTH_NAMES,
  DAYS_OF_WEEK,
}
