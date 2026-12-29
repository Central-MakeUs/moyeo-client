/**
 * shared/api public API.
 *
 * 상위 layer는 `@/shared/api/generated/...` 같은 내부 경로를 직접 참조하지 않고 여기만 쓴다.
 * (steiger `fsd/no-public-api-sidestep`)
 *
 * `generated` 아래는 Orval이 `clean: true`로 재생성하므로 이 파일을 그쪽에 두지 않는다.
 * 새 태그를 쓰게 되면 아래에 re-export를 추가한다.
 */

export * from './generated/auth/auth';
export * from './generated/development-auth/development-auth';
export * from './generated/feedback/feedback';
export * from './generated/meeting/meeting';
export * from './generated/member/member';
// `get`·`save`·`_delete`만으로는 무엇인지 알 수 없어 도메인 이름을 붙여 공개한다. (server-requests.md O1)
export {
  get as getMyProfileImage,
  getGetQueryKey as getMyProfileImageQueryKey,
  save as saveMyProfileImage,
  _delete as deleteMyProfileImage,
} from './generated/member/member';
export * from './generated/time/time';
export * from './generated/departure-place/departure-place';
export * from './generated/meeting/meeting';
// my-place와 member가 같은 operationId(`save`·`delete`)를 써서 orval이 my-place 쪽을 `save1`·`delete1`로 바꿔 생성한다.
// 숫자 접미사는 재생성 순서에 따라 바뀔 수 있어 `export *` 대신 도메인 이름을 붙여 공개한다.
// 서버가 operationId를 구체화하면(docs/features/HOME-01-A/server-requests.md O1) 정리한다.
export {
  findAll as findMyPlaces,
  getFindAllQueryKey as getMyPlacesQueryKey,
  useFindAll as useMyPlaces,
  save1 as saveMyPlace,
  useSave1 as useSaveMyPlace,
  delete1 as deleteMyPlace,
  rename as updateMyPlace,
} from './generated/my-place/my-place';
export * from './generated/schemas';

export { createMeeting, buildCreateMeetingFormData, CREATE_MEETING_PATH } from './create-meeting';
export { buildUpdateMeetingFormData, updateMeetingInfo } from './update-meeting';
export { fetchServerToday } from './fetch-server-today';

export { AXIOS_INSTANCE, customInstance, toApiAssetUrl } from './axios-instance';
export type { BodyType, ErrorType } from './axios-instance';

export {
  configureAuth,
  getAuthToken,
  isUnauthorizedExempt,
  notifyUnauthorized,
} from './auth-token';
