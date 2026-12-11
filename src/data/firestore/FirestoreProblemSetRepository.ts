import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type CollectionReference,
  type DocumentData,
  type QuerySnapshot,
} from 'firebase/firestore'
import FirebaseClient from '../firebase/FirebaseClient.ts'
import type { ProblemSet, ProblemSetInput, ProblemSetItem } from '../../domain/problemSet/problemSet.ts'
import type { ProblemSetRepository } from '../../domain/ports.ts'

// 문제집은 다른 사용자도 읽을 수 있어야 해서 users/{uid} 아래가 아니라 problemSets 컬렉션 한곳에 둡니다.
// 다른 저장소처럼 서버에서만 읽습니다.
class FirestoreProblemSetRepository implements ProblemSetRepository {
  private readonly sets: CollectionReference
  private readonly uid: string

  constructor(uid: string) {
    this.sets = collection(FirebaseClient.getInstance().db, 'problemSets')
    this.uid = uid
  }

  async create(input: ProblemSetInput): Promise<void> {
    await addDoc(this.sets, {
      ownerId: this.uid,
      title: input.title,
      isPublic: input.isPublic,
      items: input.items.map(toItemData),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }

  // Rules는 쿼리 결과가 모두 읽을 수 있는 문서일 때만 허용하므로, 쿼리에도 Rules와 같은 조건을 넣습니다.
  async findMine(): Promise<ProblemSet[]> {
    return toSortedSets(await getDocsFromServer(query(this.sets, where('ownerId', '==', this.uid))))
  }

  async findPublic(): Promise<ProblemSet[]> {
    return toSortedSets(await getDocsFromServer(query(this.sets, where('isPublic', '==', true))))
  }

  async findById(id: string): Promise<ProblemSet | null> {
    const snapshot = await getDocFromServer(doc(this.sets, id))
    if (!snapshot.exists()) {
      return null
    }
    return toProblemSet(snapshot.id, snapshot.data({ serverTimestamps: 'estimate' }))
  }

  async update(id: string, input: ProblemSetInput): Promise<void> {
    await updateDoc(doc(this.sets, id), {
      title: input.title,
      isPublic: input.isPublic,
      items: input.items.map(toItemData),
      updatedAt: serverTimestamp(),
    })
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(this.sets, id))
  }
}

function toItemData(item: ProblemSetItem): DocumentData {
  return { platform: item.platform, number: item.number, title: item.title }
}

// 다른 필드로 정렬하는 조건을 쿼리에 넣으면 복합 색인을 따로 만들어야 해서, 받아 온 뒤 정렬합니다.
function toSortedSets(snapshot: QuerySnapshot): ProblemSet[] {
  const sets = snapshot.docs.map((document) => toProblemSet(document.id, document.data({ serverTimestamps: 'estimate' })))
  sets.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
  return sets
}

function toProblemSet(id: string, data: DocumentData): ProblemSet {
  return {
    id,
    ownerId: data.ownerId,
    title: data.title,
    isPublic: data.isPublic,
    items: data.items.map((item: DocumentData) => ({
      platform: item.platform,
      number: item.number,
      title: item.title,
    })),
    createdAt: data.createdAt.toDate(),
    updatedAt: data.updatedAt.toDate(),
  }
}

export default FirestoreProblemSetRepository
