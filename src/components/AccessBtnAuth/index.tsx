import React, {FunctionComponent, useEffect} from 'react';
import {AdminAccess} from "@/common/data";
import {useAccess} from "umi";

type AccessBtnAuthProps = {
  authority: AdminAccess,
  propsChildren?: React.ReactNode,
  children: React.ReactNode,
}

export const AccessBtnAuth: FunctionComponent<AccessBtnAuthProps> = ({authority, propsChildren, children}) => {

  const access = useAccess();
  if (access[authority.toString()]) {
    return (
      <>
        {children}
      </>
    )
  }
  return (
    <>
      {propsChildren?propsChildren:''}
    </>
  )
}

export default AccessBtnAuth
