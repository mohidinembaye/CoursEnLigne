donne dans lordre tous les middlewares lorsque le client demande /auth/api/register

middlewares:app.ts(requestid,pinot,helmet,cors,ratelimitglobal),validate(zod)


expliquer pourquoi authenticate nest pas executer

parceque authenticate gere la gestion des tockens apres la connexion ici on est dans /register donc on pas besoin de gerer un tocken pour linscription

{
    "name":"   awa ndiaye   ",
    "email":"AWA@EXAMPLE.COM",
    "password":"passer1234",
    "password_confirmation":"passer1234",
    "role":"admin"
}

pour cette requette donne les valeur recues par authserviceregister
name,email,password,password_confirmation  

expliquer ce qui arrive au champ role et pourquoi le role est learner par defaut 
role nest arriver parce que registerinput na pas de role zod
parceque lors de linscription lors de linsertion dans la base de donne le champ role est directement fixe la la fonction register dans authservice avec create role="learner" donc on ne peut pas creer dadmin  depusi /register

citer les quatre tables normalement alimenter apres ue inscription reussi
users(crypte),auth_audit_event(non crypte),onetimetocken(crypter),refreshtocken(crypter)

pourquoi findby nest pas suffisant pour garantir lunicite
parceque findbyemail retourne le premier mail cherche le premier quil trouve et le retourne et il peut en avoir dautre apres ce dernier
quel autre protection existe ,quel  erreur peut elle produire

apres une inscription reussi le terminal doit afficher un log structurer contenant unique:
-lidentifiant du compte
-le nom du compte
-le message nouveau compte creer .
contrainte:
-aucun log si linscription echoue 
-aucun motdepasse email ou jeton dans ce log
-utiliser le logger du projet pas de console.log


  logger.info({nomducompte: user.name},' nouveau compte creer',)


  la reponse 201 ceated doit contenir Location /api/users/{id-nouvelutilisateur}


toute les reponse doivent inclure lidentifiant deja placer dans lentete x-request-id:{
    SUCCESS:TRUE,
    DATA:FDDGD,
    REQUEST-ID
}