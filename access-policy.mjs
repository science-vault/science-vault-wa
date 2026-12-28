// Permission decisions use Firestore account documents, never a local role choice.
export function canOpenPage(state,page){
 if(page.id==='index.html')return true;
 if(page.adminOnly===true||page.id==='admin-adaptive-map.html'||page.id==='admin-written-mastery.html'||page.id==='admin-ai-quota.html'||page.id==='admin-ai-backend.html')return !!(state?.ready&&state?.admin===true&&state?.user?.emailVerified===true&&!state?.error);
 if(page.id==='admin-parent-links.html')return !!(state?.ready&&state.admin===true&&state.user?.emailVerified===true&&!state.error);
 if(page.id==='parent-dashboard.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.user.emailVerified===true&&state.member?.role==='parent'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false);
 if(page.id==='study-guides.html')return !!(state?.ready&&!state.error&&state.user?.uid&&(state.admin===true&&state.user.emailVerified===true||state.member?.status==='active'&&state.member.registrationVersion===2&&['student','teacher'].includes(state.member.role)&&(state.member.role!=='teacher'||state.user.emailVerified===true)&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['topic-hub.html']!==false));
 if(page.id==='rubric-moderation.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.user.emailVerified===true&&(state.admin===true||state.member?.role==='teacher'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]===true));
 if(page.id==='written-practice.html')return !!(state?.ready&&!state.error&&state.user?.uid&&(state.admin===true&&state.user.emailVerified===true||state.member?.role==='student'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['student-quiz.html']!==false));
 if(page.id==='exam-planner.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.member?.role==='student'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false);
 if(page.id==='parent-sharing.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.member?.role==='student'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false);
 if(state?.member?.role==='parent'&&!state.admin)return false;
 if(page.id==='teacher-marking.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.user.emailVerified===true&&(state.admin===true||state.member?.role==='teacher'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['teacher-classes.html']!==false));
 if(page.id==='personal-revision.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.member?.role==='student'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['student-quiz.html']!==false);
 if(['admin-school-onboarding.html','admin-launch-readiness.html'].includes(page.id))return !!(state?.ready&&!state.error&&state.admin===true&&state.user?.emailVerified===true);
 if(page.id==='learning-notifications.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.member?.status==='active'&&state.member.registrationVersion===2&&['student','teacher'].includes(state.member.role)&&state.member.permissions?.[page.id]!==false&&(state.member.role!=='teacher'||state.user.emailVerified===true&&state.member.permissions?.['teacher-classes.html']!==false));
 if(page.id==='admin-licensing.html')return !!(state?.ready&&!state.error&&state.admin===true&&state.user?.emailVerified===true);
 if(page.id==='student-progress-suite.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.member?.role==='student'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false);
 if(page.id==='teacher-gradebook.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.user.emailVerified===true&&state.member?.role==='teacher'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['teacher-classes.html']!==false);
 if(page.id==='admin-leadership-analytics.html')return !!(state?.ready&&!state.error&&state.admin===true&&state.user?.emailVerified===true);
 if(page.id==='student-learning-studio.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.member?.role==='student'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['adaptive-assessment.html']!==false&&state.member.permissions?.['student-quiz.html']!==false);
 if(page.id==='teacher-learning-studio.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.user.emailVerified===true&&state.member?.role==='teacher'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['teacher-classes.html']!==false);
 if(page.id==='teacher-advanced-analytics.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.user.emailVerified===true&&state.member?.role==='teacher'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['teacher-classes.html']!==false);
 if(page.id==='teacher-interventions.html')return !!(state?.ready&&!state.error&&state.user?.uid&&state.user.emailVerified===true&&state.member?.role==='teacher'&&state.member.status==='active'&&state.member.registrationVersion===2&&state.member.permissions?.[page.id]!==false&&state.member.permissions?.['teacher-classes.html']!==false);
 if(['file-directory.html','admin-activity.html','admin-reports.html'].includes(page.id))return !!state?.admin && !state?.error;
 if(!state?.user||state.error)return false;
 if(state.admin)return true;
 const member=state.member;
 if(!member||!['student','teacher'].includes(member.role)||member.status!=='active'||member.registrationVersion!==2)return false;
 if(member.role==='teacher'&&!state.user.emailVerified)return false;
 const value=member.permissions?.[page.id];
 return typeof value==='boolean'?value:(member.role==='student'&&page.studentDefault===true)||(member.role==='teacher'&&page.teacherDefault===true);
}
export function accessReason(state){
 if(state?.error)return'Access settings could not be loaded. Please try again. The site owner may need to finish Firebase setup.';
 if(!state?.user)return'Log in or create an account to continue.';
 if(!state.member&&!state.admin)return'Choose your account type on the account page to finish registration.';
 if(state.member?.status==='pending')return'Your account is waiting for approval from the site owner.';
 if(state.member?.status==='suspended')return'Access to this account has been suspended. Contact the site owner.';
 if(['teacher','parent'].includes(state.member?.role)&&!state.user.emailVerified)return'Verify your email on the account page before using your approved teacher access.';
 return'This page is not included in your account access. Contact the site owner if you need it.';
}

