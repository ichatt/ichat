import React , {useState} from "react"

interface LoginForm {
    email :string ,
    password : string
}

export default function Login() {
    const [form , setForm] = useState<LoginForm>({
      email: "",
      password : ""
    })

    const handleChange = (e:React.ChangeEvent<HTMLInputElement>) => {
        const {name , value} = e.target

        setForm({
            ...form , 
            [name]:value
        })
    }

 return (
    <>
      <input name="email" onChange={handleChange} value = {form.email}/>
      <input name="password" onChange={handleChange} />
    </>
  )
}