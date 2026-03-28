import AppRouter from './router/AppRouter'
import { AuthProvider } from './context/AuthContext'
import { DailyDoseProvider } from './context/DailyDoseContext'
import { LoungeProvider } from './context/LoungeContext'
import { StoriesProvider } from './context/StoriesContext'
import { SubscriptionProvider } from './context/SubscriptionContext'
import { StudyMaterialProvider } from './context/StudyMaterialContext'
import { QuestionBankProvider } from './context/QuestionBankContext'
import { AdminProvider } from './context/AdminContext'
import { SupportProvider } from './context/SupportContext'
import { UsersProvider } from './context/UsersContext'

function App() {
  return (
    <AuthProvider>
      <DailyDoseProvider>
        <LoungeProvider>
          <StoriesProvider>
            <SubscriptionProvider>
              <StudyMaterialProvider>
                <QuestionBankProvider>
                  <AdminProvider>
                    <SupportProvider>
                      <UsersProvider>
                        <AppRouter />
                      </UsersProvider>
                    </SupportProvider>
                  </AdminProvider>
                </QuestionBankProvider>
              </StudyMaterialProvider>
            </SubscriptionProvider>
          </StoriesProvider>
        </LoungeProvider>
      </DailyDoseProvider>
    </AuthProvider>
  )
}

export default App
