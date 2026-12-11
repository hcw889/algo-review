import ProblemSetForm from '../components/ProblemSetForm.tsx'

function ProblemSetCreatePage() {
  return (
    <section>
      <h2>새 문제집</h2>
      <ProblemSetForm problemSet={null} />
    </section>
  )
}

export default ProblemSetCreatePage
