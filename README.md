<!-- Daisy ui --> it will provide better ui for everything
<!-- react-hook-form -->
it will help to make form with the help of useForm hook with minimum code and schema validation will be done by this
it will give a ison format data that can be directly used into it 

<!-- zod library --> we will use it for schema validation in frontend

///we can't use zod directly there is a need of hook-form resolver 



<!-- // function SignUp(){
//     const [name,setName] = useState('');
//     const [email,setEmail] = useState('');
//     const [password,setPassword] = useState('');

//     const handleSubmit = (e)=>{
//         e.preventDefault();

//         //validation

//         //form ko submit kr denge
//         //backend submit
//     }
//     return(
//         <>
//         <form onSubmit={handleSubmit}>
//             <input type="text" value={name} placeholder="Enter your firstName" onChange={(e)=>setName(e.target.value)}></input>
//             <input type="email" value={email} placeholder="Enter your Email" onChange={(e)=>setEmail(e.target.value)}></input>
//             <input type="password" value={password} placeholder="Enter your Password" onChange={(e)=>setPassword(e.target.value)}></input>
//             <button type="submit">Submit</button>
//         </form>
        
//         </>
//     )
// }

 -->

 <!-- Error will be like this -->
// const errors =
// {
//     firstName:{
//         type: 'minLength'  //types of validation the failed
//         message : 'firstName should contain atleat 3 characters'
//     }

      email: undefined  //if no error 

// }



   <!-- {errors.firstName && (<span>{errors.firstName.message}</span>)} -->
   //iska mtlb hai ki agar pahla true hoga to second as output aa jaega and agar phla false hua to phla hi output aaega 


   <!-- Cors policy issue -->
   -- if frontend is hosting on other port and backend on another port number then it can give cors error because browser will directly deny to connect with backend server for security reason
   --ye isiliye hota hai taki agar koi v backend se connect hota hai toke lekar to backend agar allow krega tbhi wo connect hoga warna cors error de dega 

   --backend token dene k sath sath btata hai ki kaun iska use kr skta hai 

   <!-- monaco editor for editor page -->

