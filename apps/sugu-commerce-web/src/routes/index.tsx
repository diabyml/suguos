import { createFileRoute } from '@tanstack/react-router'
import { resources } from '@sugu/i18n'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <div className="p-2">
      <h1>{resources['fr-ML'].common.app.commerceName}</h1>
      <p>{resources['fr-ML'].common.app.foundationReady}</p>
    </div>
  )
}
