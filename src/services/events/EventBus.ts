import type { StudyEvent, StudyObserver } from './StudyEvent.ts'

// 구독자를 모아 두고, 일이 생기면 구독한 순서대로 모두에게 알립니다. 알리는 쪽은 구독자가 누구인지 모릅니다.
class EventBus {
  private observers: StudyObserver[] = []

  subscribe(observer: StudyObserver): void {
    this.observers.push(observer)
  }

  unsubscribe(observer: StudyObserver): void {
    this.observers = this.observers.filter((item) => item !== observer)
  }

  publish(event: StudyEvent): void {
    for (const observer of this.observers) {
      observer.update(event)
    }
  }
}

export default EventBus
