import { useCallback, useEffect, useState } from "react";
import {
  cancelFollowRequest, getErrorMessage, isDemoUser, loadFollowState,
  loadMutualFollowState, setFollow as persistFollow,
} from "./socialService.js";

export default function useProfessionalRelationship({ client, session, profileId, isPrivate = false, notify }) {
  const userId = session?.user?.id || "";
  const [state, setState] = useState({ loaded: false, isFollowing: false, requestStatus: "", canMessage: false, otherFollows: false, busy: false });

  useEffect(() => {
    let active = true;
    if (!userId || !profileId || userId === profileId || isDemoUser(userId) || isDemoUser(profileId)) {
      setState({ loaded: true, isFollowing: false, requestStatus: "", canMessage: false, otherFollows: false, busy: false });
      return () => { active = false; };
    }
    setState(current => ({ ...current, loaded: false }));
    Promise.all([loadFollowState(client, userId, profileId), loadMutualFollowState(client, userId, profileId)])
      .then(([follow, mutual]) => {
        if (active) setState({ loaded: true, isFollowing: follow.isFollowing, requestStatus: follow.requestStatus, canMessage: mutual.canMessage, otherFollows: mutual.otherFollowsUser, busy: false });
      })
      .catch(error => {
        if (active) {
          setState(current => ({ ...current, loaded: true }));
          notify?.(getErrorMessage(error, "Não foi possível carregar as conexões deste perfil."));
        }
      });
    return () => { active = false; };
  }, [client, userId, profileId, notify]);

  const toggleFollow = useCallback(async () => {
    if (!userId) {
      notify?.("Entre na sua conta para seguir este profissional.");
      return;
    }
    if (isDemoUser(userId) || userId === profileId || state.busy) return;
    setState(current => ({ ...current, busy: true }));
    try {
      let result;
      if (state.requestStatus === "pending") {
        await cancelFollowRequest(client, userId, profileId);
        result = "not-following";
      } else {
        result = await persistFollow(client, userId, profileId, !state.isFollowing, isPrivate);
      }
      let mutual = { canMessage: false, otherFollowsUser: state.otherFollows };
      try { mutual = await loadMutualFollowState(client, userId, profileId); } catch { /* The follow action still succeeded. */ }
      setState(current => ({ ...current, loaded: true, busy: false, isFollowing: result === "following", requestStatus: result === "requested" ? "pending" : "", canMessage: mutual.canMessage, otherFollows: mutual.otherFollowsUser }));
      notify?.(result === "requested" ? "Solicitação de seguimento enviada." : result === "following" ? "Você começou a seguir este perfil." : "Você deixou de seguir este perfil.");
    } catch (error) {
      setState(current => ({ ...current, busy: false }));
      notify?.(getErrorMessage(error, "Não foi possível atualizar o seguimento."));
    }
  }, [client, userId, profileId, isPrivate, state, notify]);

  return { ...state, toggleFollow, signedIn: Boolean(userId), isOwn: Boolean(userId && userId === profileId) };
}

